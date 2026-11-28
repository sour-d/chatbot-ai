import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer, supabaseAdmin } from "@/lib/supabase-server";
import { stripe, isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isStripeConfigured()) return NextResponse.json({ error: "stripe_not_configured" }, { status: 501 });
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  const { data: profile } = await supabaseAdmin()
    .from("profiles").select("stripe_customer_id").eq("id", auth.user.id).single();
  const customer = profile?.stripe_customer_id as string | null;
  if (!customer) return NextResponse.json({ error: "no_customer" }, { status: 404 });

  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin;
  try {
    const session = await stripe().billingPortal.sessions.create({ customer, return_url: `${origin}/settings` });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[stripe] portal failed:", (err as Error)?.message);
    return NextResponse.json({ error: "portal_failed" }, { status: 500 });
  }
}
