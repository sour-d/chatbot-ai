import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/** POST { personaId } — block. DELETE ?personaId= — unblock. */
export async function POST(req: NextRequest) {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const { personaId } = (await req.json().catch(() => ({}))) as { personaId?: string };
  if (!personaId) return NextResponse.json({ error: "personaId required" }, { status: 400 });

  const { error } = await supabase
    .from("blocks")
    .insert({ user_id: auth.user.id, persona_id: personaId });
  if (error && error.code !== "23505") return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const personaId = req.nextUrl.searchParams.get("personaId");
  if (!personaId) return NextResponse.json({ error: "personaId required" }, { status: 400 });

  const { error } = await supabase
    .from("blocks").delete().eq("user_id", auth.user.id).eq("persona_id", personaId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
