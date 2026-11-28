import { NextResponse } from "next/server";
import { supabaseServer, supabaseAdmin } from "@/lib/supabase-server";
import { reconcileCustomer } from "@/lib/stripe-sync";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

/** POST /api/stripe/reconcile — mirror this user's Stripe subscriptions into the DB. */
export async function POST() {
  if (!isStripeConfigured()) return NextResponse.json({ error: "stripe_not_configured" }, { status: 501 });

  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  const { data: profile } = await supabaseAdmin()
    .from("profiles").select("stripe_customer_id").eq("id", auth.user.id).single();
  const customerId = profile?.stripe_customer_id as string | null;
  if (!customerId) return NextResponse.json({ tier: "free", reason: "no_customer" });

  try {
    const applied = await reconcileCustomer(customerId);
    return NextResponse.json({ tier: applied?.tier ?? "free" });
  } catch (err) {
    console.error("[stripe] reconcile failed:", (err as Error)?.message);
    return NextResponse.json({ error: "reconcile_failed" }, { status: 500 });
  }
}
