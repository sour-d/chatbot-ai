import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer, supabaseAdmin } from "@/lib/supabase-server";
import { stripe, isStripeConfigured, priceIdFor } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "stripe_not_configured", hint: "Add STRIPE_SECRET_KEY + price ids to .env.local" }, { status: 501 });
  }
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  const { plan } = (await req.json().catch(() => ({}))) as { plan?: "monthly" | "annual" };
  if (plan !== "monthly" && plan !== "annual") return NextResponse.json({ error: "plan required" }, { status: 400 });

  const db = supabaseAdmin();
  const { data: profile } = await db.from("profiles").select("stripe_customer_id").eq("id", auth.user.id).single();

  let customerId = profile?.stripe_customer_id as string | null;
  if (!customerId) {
    const customer = await stripe().customers.create({
      email: auth.user.email ?? undefined,
      metadata: { user_id: auth.user.id },
    });
    customerId = customer.id;
    await db.from("profiles").update({ stripe_customer_id: customerId }).eq("id", auth.user.id);
  }

  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin;
  try {
    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceIdFor(plan), quantity: 1 }],
      allow_promotion_codes: true,
      success_url: `${origin}/upgrade?status=success`,
      cancel_url: `${origin}/upgrade?status=cancelled`,
      client_reference_id: auth.user.id,
      metadata: { user_id: auth.user.id },
      subscription_data: { metadata: { user_id: auth.user.id } },
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[stripe] checkout failed:", (err as Error)?.message);
    return NextResponse.json({ error: "checkout_failed" }, { status: 500 });
  }
}
