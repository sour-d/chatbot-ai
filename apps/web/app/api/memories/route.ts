import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { listMemoryRows } from "@/lib/data";

export const dynamic = "force-dynamic";

async function me() {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  return { supabase, user: data.user };
}

export async function GET(req: NextRequest) {
  const { user } = await me();
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const personaId = req.nextUrl.searchParams.get("personaId");
  if (!personaId) return NextResponse.json({ error: "personaId required" }, { status: 400 });
  return NextResponse.json({ memories: await listMemoryRows(user.id, personaId) });
}

export async function POST(req: NextRequest) {
  const { supabase, user } = await me();
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const { personaId, content } = (await req.json()) as { personaId?: string; content?: string };
  if (!personaId || !content?.trim()) return NextResponse.json({ error: "personaId and content required" }, { status: 400 });
  if (content.length > 500) return NextResponse.json({ error: "keep a memory under 500 characters" }, { status: 400 });

  const { data, error } = await supabase
    .from("memories")
    .insert({ user_id: user.id, persona_id: personaId, content: content.trim() })
    .select("id, content, pinned, updated_at")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ memory: { id: data.id, content: data.content, pinned: data.pinned, updatedAt: data.updated_at } });
}
