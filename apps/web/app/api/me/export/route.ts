import { NextResponse } from "next/server";
import { supabaseServer, supabaseAdmin } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/** GET /api/me/export — DSAR / data-export (GDPR, DPDP, CCPA). */
export async function GET() {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const uid = auth.user.id;

  const [profile, conversations, messages, memories, media, subscriptions, usage] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
    supabase.from("conversations").select("*").eq("user_id", uid),
    supabase.from("messages").select("*").eq("user_id", uid),
    supabase.from("memories").select("*").eq("user_id", uid),
    supabase.from("generated_media").select("*").eq("user_id", uid),
    supabase.from("subscriptions").select("*").eq("user_id", uid),
    supabase.from("usage_counters").select("*").eq("user_id", uid),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    account: { id: uid, email: auth.user.email },
    profile: profile.data,
    conversations: conversations.data,
    messages: messages.data,
    memories: memories.data,
    generatedMedia: media.data,
    subscriptions: subscriptions.data,
    usage: usage.data,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "content-type": "application/json",
      "content-disposition": `attachment; filename="chat-export-${uid}.json"`,
    },
  });
}
