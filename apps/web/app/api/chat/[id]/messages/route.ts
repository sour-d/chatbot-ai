import { NextResponse, type NextRequest } from "next/server";
import { assembleSystemPrompt, generateReply, splitText, pickModel, MODELS, replyCostMicros, classifyMessage, CRISIS_REPLY } from "@repo/ai";
import { getRequestAuth } from "@/lib/auth-request";
import { consumeMessageAllowance, getMe, getMemories } from "@/lib/data";
import { maybeExtractMemories } from "@/lib/extraction";
import { teaserFor, TEASERS_PER_DAY } from "@/lib/teasers";
import type { SupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Teaser { id: string; text: string; type: "text" | "photo"; createdAt: string }

/** Insert up to N locked teasers per conversation per day (no model calls, no cost). */
async function ensureTeasers(
  db: SupabaseClient,
  args: { userId: string; conversationId: string; personaId: string; category: string },
): Promise<Teaser[]> {
  const dayStart = new Date();
  dayStart.setUTCHours(0, 0, 0, 0);
  const { data: existing } = await db
    .from("messages").select("id").eq("conversation_id", args.conversationId)
    .eq("locked", true).gte("created_at", dayStart.toISOString());

  const need = Math.max(TEASERS_PER_DAY - (existing?.length ?? 0), 0);
  const out: Teaser[] = [];
  for (let i = 0; i < need; i++) {
    const t = teaserFor({ id: args.personaId, category: args.category }, (existing?.length ?? 0) + i);
    const { data } = await db.from("messages").insert({
      conversation_id: args.conversationId, user_id: args.userId, client_uuid: crypto.randomUUID(),
      role: "assistant", type: t.type, text: t.text, locked: true,
    }).select("id, text, type, created_at").single();
    if (data) out.push({ id: data.id, text: data.text, type: data.type as Teaser["type"], createdAt: data.created_at });
  }
  if (out.length > 0) {
    await db.from("conversations").update({ last_message_at: new Date().toISOString() }).eq("id", args.conversationId);
  }
  return out;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: conversationId } = await params;
  const { client: supabase, user } = await getRequestAuth(req);
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const userId = user.id;

  const { text, clientUuid, imageUrl } = (await req.json()) as { text?: string; clientUuid: string; imageUrl?: string };
  const trimmed = text?.trim() ?? "";
  if ((!trimmed && !imageUrl) || !clientUuid) return NextResponse.json({ error: "bad request" }, { status: 400 });

  const db = supabase;
  const { data: convo } = await db.from("conversations")
    .select("id, user_id, persona_id, personas(system_prompt, name, model_override, category)")
    .eq("id", conversationId).eq("user_id", userId).single();
  if (!convo) return NextResponse.json({ error: "not found" }, { status: 404 });

  const { data: blocked } = await db
    .from("blocks").select("persona_id").eq("user_id", userId).eq("persona_id", convo.persona_id).maybeSingle();
  if (blocked) return NextResponse.json({ error: "blocked" }, { status: 403 });

  const persona = convo.personas as unknown as {
    system_prompt: string; name: string; model_override: string | null; category: string;
  };

  const me = await getMe(userId, supabase);
  const unlimited = me.entitlement.tier === "premium";

  // moderation gate — crisis protocol, minor hard stop, or block.
  const verdict = await classifyMessage(trimmed, conversationId);
  if (verdict.kind === "minor") {
    await db.from("moderation_events").insert({
      user_id: userId, category: "minor_disclosure", action: "filter",
      detail: { surface: "chat", source: verdict.source },
    });
    return NextResponse.json(
      { error: "minor", message: "This space is 18+ only. If you're under 18, please come back when you're older." },
      { status: 422 },
    );
  }
  if (verdict.kind === "block") {
    await db.from("moderation_events").insert({
      user_id: userId, category: verdict.category ?? "prohibited", action: "filter",
      detail: { surface: "chat", source: verdict.source },
    });
    return NextResponse.json({ error: "filtered", category: verdict.category }, { status: 422 });
  }

  const encoder = new TextEncoder();
  const sse = (obj: unknown) => encoder.encode(`data: ${JSON.stringify(obj)}\n\n`);

  // Crisis: fixed safety protocol (never model-generated, never paywalled).
  if (verdict.kind === "crisis") {
    const remainingNow = unlimited ? -1 : (me.usage.remaining ?? 0);
    await db.from("messages").insert({
      conversation_id: conversationId, user_id: userId, client_uuid: clientUuid,
      role: "user", type: "text", text: trimmed,
    });
    const { data: saved } = await db.from("messages").insert({
      conversation_id: conversationId, user_id: userId, client_uuid: crypto.randomUUID(),
      role: "assistant", type: "text", text: CRISIS_REPLY, model: "safety-protocol",
    }).select("id").single();
    await db.from("moderation_events").insert({
      user_id: userId, category: "crisis", action: "support",
      detail: { surface: "chat", source: verdict.source, message_id: saved?.id ?? null },
    });
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(sse({ t: "meta", remaining: remainingNow, personaName: persona.name }));
        for (const chunk of CRISIS_REPLY.match(/.{1,60}/g) ?? []) {
          controller.enqueue(sse({ t: "delta", text: chunk }));
        }
        controller.enqueue(sse({ t: "done", messageId: saved?.id, remaining: remainingNow }));
        controller.close();
      },
    });
    return new Response(body, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache" } });
  }

  // atomic daily limit — when hit, leave locked teasers and return 402.
  const remaining = await consumeMessageAllowance(unlimited, supabase);
  if (remaining !== -1 && remaining <= 0) {
    const teasers = await ensureTeasers(db, {
      userId, conversationId, personaId: convo.persona_id as string, category: persona.category,
    });
    return NextResponse.json({ error: "limit_reached", teasers }, { status: 402 });
  }

  // persist user message (clientUuid dedupes offline retries)
  const { error: insErr } = await db.from("messages")
    .insert({
      conversation_id: conversationId, user_id: userId, client_uuid: clientUuid,
      role: "user", type: imageUrl ? "photo" : "text",
      text: trimmed || null, image_url: imageUrl ?? null,
    })
    .select("id, created_at").single();
  if (insErr && insErr.code !== "23505") return NextResponse.json({ error: "insert failed" }, { status: 500 });

  const memories = await getMemories(userId, convo.persona_id as string, supabase);
  const system = assembleSystemPrompt(persona.system_prompt, memories);
  const { data: history } = await db.from("messages")
    .select("role, text, image_url")
    .eq("conversation_id", conversationId).eq("locked", false).order("created_at").limit(24);
  const chat = (history ?? [])
    .filter((m) => m.role !== "system" && (m.text || m.image_url))
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.image_url ? `[he sent a photo]${m.text ? ` ${m.text}` : ""}` : (m.text as string),
    }));

  const modelKey = pickModel({ premium: unlimited, personaOverride: persona.model_override });

  // Generate in full, then deliver as a few short "texts" with human pauses.
  const reply = await generateReply({ modelKey, system, messages: chat, sessionId: conversationId });

  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(sse({ t: "meta", remaining, personaName: persona.name }));

      if (!reply.text.trim() || reply.error) {
        console.error("[chat] empty completion:", reply.error);
        const hint = reply.error?.includes("Model access is disabled")
          ? "This model isn't enabled for the workspace yet. Enable it in the OpenCode Console, then try again."
          : "She had to step away — try again in a moment.";
        controller.enqueue(sse({ t: "error", message: hint }));
        controller.enqueue(sse({ t: "done", messageId: null, remaining }));
        controller.close();
        return;
      }

      const parts = splitText(reply.text);
      let lastId: string | null = null;
      try {
        for (let i = 0; i < parts.length; i++) {
          // human rhythm: pause before each text, longer before the first
          await sleep(i === 0 ? 700 + Math.random() * 900 : 400 + Math.random() * 800);
          controller.enqueue(sse({ t: "part", index: i }));

          // type it out in small chunks
          const words = parts[i].split(/(\s+)/);
          let buf = "";
          for (const w of words) {
            buf += w;
            if (buf.length >= 14) {
              controller.enqueue(sse({ t: "delta", text: buf }));
              buf = "";
              await sleep(22 + Math.random() * 30);
            }
          }
          if (buf) controller.enqueue(sse({ t: "delta", text: buf }));

          const isLast = i === parts.length - 1;
          const { data: saved } = await db.from("messages")
            .insert({
              conversation_id: conversationId, user_id: userId, client_uuid: crypto.randomUUID(),
              role: "assistant", type: "text", text: parts[i],
              model: MODELS[modelKey].id,
              tokens_in: isLast ? (reply.usage?.inputTokens ?? null) : null,
              tokens_out: isLast ? (reply.usage?.outputTokens ?? null) : null,
              ai_cost_micros: isLast && reply.usage ? replyCostMicros(MODELS[modelKey], reply.usage) : null,
            })
            .select("id").single();
          lastId = saved?.id ?? lastId;
        }
        await db.from("conversations").update({ last_message_at: new Date().toISOString() }).eq("id", conversationId);
        controller.enqueue(sse({ t: "done", messageId: lastId, remaining }));
        void maybeExtractMemories(db, {
          userId, conversationId, personaId: convo.persona_id as string, existing: memories,
        }).catch((e) => console.error("[memory] store failed:", (e as Error)?.message));
      } catch (err) {
        console.error("[chat] delivery failed:", (err as Error)?.message);
        controller.enqueue(sse({ t: "error", message: "She had to step away — try again." }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache" } });
}
