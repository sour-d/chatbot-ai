import { NextResponse } from "next/server";
import { supabaseServer, supabaseAdmin } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * DELETE /api/me — erasure (GDPR/DPDP/CCPA).
 * Deleting the auth user cascades through profiles and every owned row
 * (schema uses ON DELETE CASCADE). Storage objects are cleaned by the weekly job.
 */
export async function DELETE() {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  const { error } = await supabaseAdmin().auth.admin.deleteUser(auth.user.id);
  if (error) {
    console.error("[account] delete failed:", error.message);
    return NextResponse.json({ error: "delete_failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
