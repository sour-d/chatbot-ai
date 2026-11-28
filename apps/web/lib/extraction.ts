import { extractMemoryCandidates } from "@repo/ai";
import type { SupabaseClient } from "@supabase/supabase-js";

const MAX_MEMORIES_PER_PERSONA = 50;

/**
 * Auto-extraction: every N assistant replies, pull durable facts from the recent
 * transcript and store them. Runs fire-and-forget after the stream closes.
 * Idempotent enough: extraction dedupes against existing memories.
 */
export async function maybeExtractMemories(
  sb: SupabaseClient,
  args: { userId: string; conversationId: string; personaId: string; existing: string[] },
): Promise<string[]> {
  const every = Number(process.env.MEMORY_EXTRACT_EVERY ?? 4);
  const { count } = await sb
    .from("messages")
    .select("*", { count: "exact", head: true })
    .eq("conversation_id", args.conversationId)
    .eq("role", "assistant");
  if (!count || count % every !== 0) return [];

  const { data: recent } = await sb
    .from("messages")
    .select("role, text, created_at")
    .eq("conversation_id", args.conversationId)
    .order("created_at", { ascending: false })
    .limit(12);
  const transcript = (recent ?? [])
    .reverse()
    .filter((m) => m.text)
    .map((m) => `${m.role}: ${m.text}`)
    .join("\n");

  const facts = await extractMemoryCandidates({ transcript, existing: args.existing, sessionId: args.conversationId });
  if (facts.length === 0) return [];

  await sb.from("memories").insert(
    facts.map((content) => ({ user_id: args.userId, persona_id: args.personaId, content })),
  );
  await pruneMemories(sb, args.userId, args.personaId);
  return facts;
}

/** Keep the newest 50, never deleting pinned facts. */
async function pruneMemories(sb: SupabaseClient, userId: string, personaId: string): Promise<void> {
  const { data } = await sb
    .from("memories")
    .select("id, pinned, updated_at")
    .eq("user_id", userId)
    .eq("persona_id", personaId)
    .order("pinned", { ascending: true })
    .order("updated_at", { ascending: true });
  if (!data || data.length <= MAX_MEMORIES_PER_PERSONA) return;
  const overflow = data.filter((m) => !m.pinned).slice(0, data.length - MAX_MEMORIES_PER_PERSONA);
  if (overflow.length > 0) {
    await sb.from("memories").delete().in("id", overflow.map((m) => m.id));
  }
}
