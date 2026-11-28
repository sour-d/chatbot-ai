import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  const body = (await req.json()) as { content?: string; pinned?: boolean };
  const patch: { content?: string; pinned?: boolean; updated_at: string } = { updated_at: new Date().toISOString() };
  if (typeof body.content === "string") {
    if (!body.content.trim()) return NextResponse.json({ error: "content cannot be empty" }, { status: 400 });
    patch.content = body.content.trim().slice(0, 500);
  }
  if (typeof body.pinned === "boolean") patch.pinned = body.pinned;

  const { data, error } = await supabase
    .from("memories").update(patch).eq("id", id).eq("user_id", auth.user.id)
    .select("id, content, pinned, updated_at").single();
  if (error) return NextResponse.json({ error: error.message }, { status: error.code === "PGRST116" ? 404 : 500 });
  return NextResponse.json({ memory: { id: data.id, content: data.content, pinned: data.pinned, updatedAt: data.updated_at } });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const { error } = await supabase.from("memories").delete().eq("id", id).eq("user_id", auth.user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
