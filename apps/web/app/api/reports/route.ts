import { NextResponse, type NextRequest } from "next/server";
import { getRequestAuth } from "@/lib/auth-request";

export const dynamic = "force-dynamic";

const REASONS = ["harassment", "sexual_minors", "self_harm", "illegal", "other"] as const;

export async function POST(req: NextRequest) {
  const { client: supabase, user } = await getRequestAuth(req);
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as {
    personaId?: string; messageId?: string; reason?: string; detail?: string;
  };
  if (!body.reason || !REASONS.includes(body.reason as (typeof REASONS)[number])) {
    return NextResponse.json({ error: "reason required" }, { status: 400 });
  }
  const detail = typeof body.detail === "string" ? body.detail.slice(0, 1000) : null;

  const { data, error } = await supabase
    .from("reports")
    .insert({
      user_id: user.id,
      persona_id: body.personaId ?? null,
      message_id: body.messageId ?? null,
      reason: body.reason,
      detail,
    })
    .select("id, status, created_at")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // severe categories also land in the moderation log for the review queue
  if (body.reason === "sexual_minors" || body.reason === "self_harm") {
    await supabase.from("moderation_events").insert({
      user_id: user.id, category: body.reason, action: "flag",
      detail: { surface: "report", report_id: data.id },
    });
  }
  return NextResponse.json({ report: data });
}
