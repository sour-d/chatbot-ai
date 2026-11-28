import { FREE_DAILY_LIMIT, type Entitlement, type Me, type Persona, type Conversation, type Message } from "@repo/types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseServer } from "./supabase-server";

function rowToPersona(r: Record<string, unknown>): Persona {
  return {
    id: r.id as string, name: r.name as string, tagline: r.tagline as string, bio: r.bio as string,
    vibeTags: (r.vibe_tags as string[]) ?? [], category: r.category as string,
    avatarUrl: (r.avatar_url as string) ?? null, introMessage: r.intro_message as string,
    modelOverride: (r.model_override as string) ?? null,
  };
}

export async function listPersonas(): Promise<Persona[]> {
  const sb = await supabaseServer();
  const { data, error } = await sb.from("personas").select("*").eq("is_active", true).order("name");
  if (error) throw error;
  return (data ?? []).map(rowToPersona);
}

export async function getPersona(id: string): Promise<Persona | null> {
  const sb = await supabaseServer();
  const { data, error } = await sb.from("personas").select("*").eq("id", id).single();
  if (error) return null;
  return rowToPersona(data);
}

/** Get-or-create the one active conversation per (user, persona). RLS-scoped. */
export async function getOrCreateConversation(
  userId: string,
  personaId: string,
  client?: SupabaseClient,
): Promise<Conversation> {
  const db = client ?? (await supabaseServer());
  const { data: existing } = await db
    .from("conversations").select("id, persona_id, last_message_at")
    .eq("user_id", userId).eq("persona_id", personaId).eq("archived", false).maybeSingle();
  if (existing) return { id: existing.id, personaId, lastMessageAt: existing.last_message_at };
  const { data, error } = await db
    .from("conversations").insert({ user_id: userId, persona_id: personaId }).select("id, last_message_at").single();
  if (error) throw error;
  return { id: data.id, personaId, lastMessageAt: data.last_message_at };
}

export async function listConversations(userId: string): Promise<(Conversation & { personaName: string })[]> {
  const sb = await supabaseServer();
  const { data, error } = await sb
    .from("conversations").select("id, persona_id, last_message_at, personas(name)")
    .eq("user_id", userId).eq("archived", false).order("last_message_at", { ascending: false, nullsFirst: false });
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id, personaId: r.persona_id, lastMessageAt: r.last_message_at,
    personaName: (r.personas as unknown as { name: string } | null)?.name ?? "Someone",
  }));
}

export async function listMessages(conversationId: string, userId: string): Promise<Message[]> {
  const sb = await supabaseServer();
  const { data, error } = await sb
    .from("messages").select("id, conversation_id, role, type, text, image_url, locked, created_at")
    .eq("conversation_id", conversationId).eq("user_id", userId).order("created_at").limit(200);
  if (error) throw error;
  return (data ?? []).map((m) => ({
    id: m.id, conversationId: m.conversation_id, role: m.role as Message["role"],
    type: m.type as Message["type"], text: m.text, imageUrl: m.image_url ?? null,
    locked: Boolean(m.locked), createdAt: m.created_at,
  }));
}

export async function getMemories(userId: string, personaId: string, client?: SupabaseClient): Promise<string[]> {
  const sb = client ?? (await supabaseServer());
  const { data } = await sb
    .from("memories").select("content").eq("user_id", userId).eq("persona_id", personaId)
    .order("pinned", { ascending: false }).limit(30);
  return (data ?? []).map((m) => m.content as string);
}

export interface MemoryRow {
  id: string;
  content: string;
  pinned: boolean;
  updatedAt: string;
}

export async function listMemoryRows(userId: string, personaId: string, client?: SupabaseClient): Promise<MemoryRow[]> {
  const sb = client ?? (await supabaseServer());
  const { data, error } = await sb
    .from("memories").select("id, content, pinned, updated_at")
    .eq("user_id", userId).eq("persona_id", personaId)
    .order("pinned", { ascending: false }).order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((m) => ({ id: m.id, content: m.content, pinned: m.pinned, updatedAt: m.updated_at }));
}

export async function getBlockedPersonaIds(userId: string): Promise<Set<string>> {
  const sb = await supabaseServer();
  const { data } = await sb.from("blocks").select("persona_id").eq("user_id", userId);
  return new Set((data ?? []).map((r) => r.persona_id as string));
}

export interface CompanionRow {
  id: string;
  personaId: string;
  personaName: string;
  avatarUrl: string | null;
  lastMessageAt: string | null;
  preview: string | null;
}

/** S10 data: conversations + the latest message preview, newest first. */
export async function listCompanions(userId: string): Promise<CompanionRow[]> {
  const sb = await supabaseServer();
  const { data: convs, error } = await sb
    .from("conversations").select("id, persona_id, last_message_at, personas(name, avatar_url)")
    .eq("user_id", userId).eq("archived", false)
    .order("last_message_at", { ascending: false, nullsFirst: false }).limit(100);
  if (error) throw error;
  if (!convs?.length) return [];

  const ids = convs.map((c) => c.id);
  const { data: msgs } = await sb
    .from("messages").select("conversation_id, text, created_at")
    .in("conversation_id", ids).order("created_at", { ascending: false }).limit(300);

  const preview = new Map<string, string>();
  for (const m of msgs ?? []) {
    if (!preview.has(m.conversation_id) && m.text) preview.set(m.conversation_id, m.text);
  }

  return convs.map((c) => ({
    id: c.id,
    personaId: c.persona_id,
    personaName: (c.personas as unknown as { name: string; avatar_url: string | null } | null)?.name ?? "Someone",
    avatarUrl: (c.personas as unknown as { name: string; avatar_url: string | null } | null)?.avatar_url ?? null,
    lastMessageAt: c.last_message_at,
    preview: preview.get(c.id) ?? null,
  }));
}

export async function getMe(userId: string, client?: SupabaseClient): Promise<Me> {
  const db = client ?? (await supabaseServer());
  const [{ data: profile }, { data: ent }, { data: usage }] = await Promise.all([
    db.from("profiles").select("display_name, birthdate").eq("id", userId).maybeSingle(),
    db.from("entitlements").select("tier, source, expires_at").eq("user_id", userId).maybeSingle(),
    db.from("usage_counters").select("msgs_sent").eq("user_id", userId).eq("day", new Date().toISOString().slice(0, 10)).maybeSingle(),
  ]);
  const tier = (ent?.tier as Entitlement["tier"]) ?? "free";
  const sent = usage?.msgs_sent ?? 0;
  return {
    id: userId,
    displayName: (profile?.display_name as string) ?? null,
    adult: Boolean(profile?.birthdate),
    entitlement: { tier, source: (ent?.source as Entitlement["source"]) ?? null, expiresAt: (ent?.expires_at as string) ?? null },
    usage: { msgsSent: sent, remaining: tier === "premium" ? null : Math.max(FREE_DAILY_LIMIT - sent, 0) },
  };
}

/** Atomic daily-limit increment (schema.sql RPC, security definer). Returns -1 when premium. */
export async function consumeMessageAllowance(premium: boolean, client?: SupabaseClient): Promise<number> {
  if (premium) return -1;
  const db = client ?? (await supabaseServer());
  const { data, error } = await db.rpc("increment_usage", { p_limit: FREE_DAILY_LIMIT });
  if (error) throw error;
  const row = (data as { msgs_today: number; remaining: number }[])[0] ?? { remaining: 0 };
  return row.remaining;
}
