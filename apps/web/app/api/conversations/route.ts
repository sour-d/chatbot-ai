import { NextResponse, type NextRequest } from "next/server";
import { getRequestAuth } from "@/lib/auth-request";
import { getOrCreateConversation } from "@/lib/data";

export const dynamic = "force-dynamic";

/** POST { personaId } — get-or-create the 1:1 conversation. Works for web + mobile. */
export async function POST(req: NextRequest) {
  const { client, user } = await getRequestAuth(req);
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  const { personaId } = (await req.json().catch(() => ({}))) as { personaId?: string };
  if (!personaId) return NextResponse.json({ error: "personaId required" }, { status: 400 });

  try {
    const convo = await getOrCreateConversation(user.id, personaId, client);
    return NextResponse.json({ conversation: convo });
  } catch {
    return NextResponse.json({ error: "could not create conversation" }, { status: 500 });
  }
}
