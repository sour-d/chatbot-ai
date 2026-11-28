import { NextResponse, type NextRequest } from "next/server";
import { assembleSystemPrompt, streamReply, pickModel, MODELS, replyCostMicros, classifyMessage, CRISIS_REPLY } from "@repo/ai";
import { supabaseServer } from "@/lib/supabase-server";
import { consumeMessageAllowance, getMe, getMemories } from "@/lib/data";
import { maybeExtractMemories } from "@/lib/extraction";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: conversationId } = await params;
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const userId = user.id;

  const { text, clientUuid } = (await req.json()) as { text: string; clientUuid: string };
  if (!text?.trim() || !clientUuid) return NextResponse.json({ error: "bad request" }, { status: 400 });

  const db = supabase;
  const { data: convo } = await db.from("conversations")
    .select("id, user_id, persona_id, personas(system_prompt, name, model_override)")
    .eq("id", conversationId).eq("user_id", userId).single();
  if (!convo) return NextResponse.json({ error: "not found" }, { status: 404 });

  const { data: blocked } = await db
    .from("blocks").select("persona_id").eq("user_id", userId).eq("persona_id", convo.persona_id).maybeSingle();
  if (blocked) return NextResponse.json({ error: "blocked" }, { status: 403 });

  const persona = convo.personas as unknown as { system_prompt: string; name: string; model_override: string | null };

  // moderation gate — crisis protocol, minor hard stop, or block.
  const verdict = await classifyMessage(text, conversationId);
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

  // Crisis: answer with a fixed safety protocol (never model-generated), persist both sides.
  if (verdict.kind === "crisis") {
    const clientUuidCrisis = crypto.randomUUID();
    await db.from("messages").insert({ conversation_id: conversationId, user_id: userId, client_uuid: clientUuid, role: "user", type: "text", text });
    const { data: saved } = await db.from("messages").insert({
      conversation_id: conversationId, user_id: userId, client_uuid: clientUuidCrisis,
      role: "assistant", type: "text", text: CRISIS_REPLY, model: "safety-protocol",
    }).select("id").single();
    await db.from("moderation_events").insert({
      user_id: userId, category: "crisis", action: "support",
      detail: { surface: "chat", source: verdict.source, message_id: saved?.id ?? null },
    });
    const enc = new TextEncoder();
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(enc.encode(`data: ${JSON.stringify({ t: "meta", remaining, personaName: persona.name })}\n\n`));
        for (const chunk of CRISIS_REPLY.match(/.{1,60}/g) ?? []) {
          controller.enqueue(enc.encode(`data: ${JSON.stringify({ t: "delta", text: chunk })}\n\n`));
        }
        controller.enqueue(enc.encode(`data: ${JSON.stringify({ t: "done", messageId: saved?.id, remaining })}\n\n`));
        controller.close();
      },
    });
    return new Response(body, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache" } });
  }

  // atomic daily limit — 402 sends the client to the paywall
  const me = await getMe(userId);
  const remaining = await consumeMessageAllowance(me.entitlement.tier === "premium");
  if (remaining !== -1 && remaining <= 0) {
    return NextResponse.json({ error: "limit_reached" }, { status: 402 });
  }

  // persist user message (clientUuid dedupes offline retries)
  const { data: userMsg, error: insErr } = await db.from("messages")
    .insert({ conversation_id: conversationId, user_id: userId, client_uuid: clientUuid, role: "user", type: "text", text })
    .select("id, created_at").single();
  if (insErr && insErr.code !== "23505") return NextResponse.json({ error: "insert failed" }, { status: 500 });

  const memories = await getMemories(userId, convo.persona_id as string);
  const system = assembleSystemPrompt(persona.system_prompt, memories);
  const { data: history } = await db.from("messages")
    .select("role, text").eq("conversation_id", conversationId).order("created_at").limit(24);
  const chat = (history ?? [])
    .filter((m) => m.role !== "system" && m.text)
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.text as string }));

  const modelKey = pickModel({ premium: me.entitlement.tier === "premium", personaOverride: persona.model_override });
  const encoder = new TextEncoder();
  const sse = (obj: unknown) => encoder.encode(`data: ${JSON.stringify(obj)}\n\n`);

  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(sse({ t: "meta", remaining, personaName: persona.name }));
      let full = "";
      type Usage = { inputTokens: number; outputTokens: number; cachedInputTokens: number };
      const capture: { usage: Usage | null; error: string | null } = { usage: null, error: null };
      try {
        for await (const delta of streamReply({
          modelKey, system, messages: chat, sessionId: conversationId,
          onUsage: (u) => { capture.usage = u; },
          onError: (m) => { capture.error = m; },
        })) {
          full += delta;
          controller.enqueue(sse({ t: "delta", text: delta }));
        }
        if (!full.trim()) {
          // provider refused (e.g. model access disabled, billing) — surface it, save nothing
          console.error("[chat] empty completion:", capture.error);
          const hint = capture.error?.includes("Model access is disabled")
            ? "This model isn't enabled for the workspace yet. Enable it in the OpenCode Console, then try again."
            : "She had to step away — try again in a moment.";
          controller.enqueue(sse({ t: "error", message: hint }));
          controller.enqueue(sse({ t: "done", messageId: null, remaining }));
          return;
        }
        const { data: saved } = await db.from("messages")
          .insert({
            conversation_id: conversationId, user_id: userId, client_uuid: crypto.randomUUID(),
            role: "assistant", type: "text", text: full,
            model: MODELS[modelKey].id,
            tokens_in: capture.usage?.inputTokens ?? null,
            tokens_out: capture.usage?.outputTokens ?? null,
            ai_cost_micros: capture.usage ? replyCostMicros(MODELS[modelKey], capture.usage) : null,
          })
          .select("id").single();
        await db.from("conversations").update({ last_message_at: new Date().toISOString() }).eq("id", conversationId);
        controller.enqueue(sse({ t: "done", messageId: saved?.id, remaining }));
        // fire-and-forget: durable memory extraction (every N replies, deduped, capped)
        void maybeExtractMemories(db, {
          userId, conversationId, personaId: convo.persona_id as string, existing: memories,
        }).catch((e) => console.error("[memory] store failed:", (e as Error)?.message));
      } catch {
        controller.enqueue(sse({ t: "error", message: "She had to step away — try again." }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache" } });
}
