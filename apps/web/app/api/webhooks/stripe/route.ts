import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase-server";
import { entitlementFor, subscriptionPeriodEnd } from "@/lib/stripe";

export const dynamic = "force-dynamic";

/**
 * Stripe webhook — signature verified, event ids deduped (Stripe retries),
 * subscription state and entitlements written server-side. Source of truth is
 * always this table, never the client.
 */
export async function POST(req: NextRequest) {
  const sig = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!sig || !secret) return NextResponse.json({ error: "not configured" }, { status: 501 });

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(body, sig, secret);
  } catch (err) {
    console.error("[stripe] bad webhook signature:", (err as Error)?.message);
    return NextResponse.json(
      { error: "bad signature", hint: "STRIPE_WEBHOOK_SECRET must match the currently running `stripe listen` session (starts with whsec_)." },
      { status: 400 },
    );
  }

  const db = supabaseAdmin();

  // idempotency: (source, event_id) is the primary key — retries become no-ops
  const { error: dup } = await db.from("webhook_events").insert({ source: "stripe", event_id: event.id });
  if (dup) {
    if (dup.code === "23505") return NextResponse.json({ ok: true, duplicate: true });
    console.error("[stripe] webhook ledger failed:", dup.message);
    return NextResponse.json({ error: "ledger" }, { status: 500 });
  }

  async function userIdFor(subscription: Stripe.Subscription): Promise<string | null> {
    const meta = subscription.metadata?.user_id;
    if (meta) return meta;
    const customer = typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id;
    if (!customer) return null;
    const { data } = await db.from("profiles").select("id").eq("stripe_customer_id", customer).maybeSingle();
    return (data?.id as string) ?? null;
  }

  async function applySubscription(subscription: Stripe.Subscription, userId?: string | null) {
    const uid = userId ?? (await userIdFor(subscription));
    if (!uid) return;
    const periodEnd = subscriptionPeriodEnd(subscription);
    const { tier, expiresAt } = entitlementFor(subscription.status, periodEnd);
    const priceId = subscription.items.data[0]?.price?.id ?? "unknown";

    await db.from("subscriptions").upsert(
      {
        user_id: uid,
        store: "stripe",
        status: subscription.status,
        tier: "premium",
        product_id: priceId,
        external_id: subscription.id,
        current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
        auto_renew: !subscription.cancel_at_period_end,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "store,external_id" },
    );

    await db.from("entitlements").upsert(
      {
        user_id: uid,
        tier,
        source: "stripe",
        expires_at: expiresAt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const uid = session.metadata?.user_id ?? session.client_reference_id ?? null;
        if (session.customer && uid) {
          const customerId = typeof session.customer === "string" ? session.customer : session.customer.id;
          await db.from("profiles").update({ stripe_customer_id: customerId }).eq("id", uid);
        }
        if (session.subscription) {
          const subId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
          const sub = await stripe().subscriptions.retrieve(subId);
          await applySubscription(sub, uid);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await applySubscription(sub);
        break;
      }
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const subId = (invoice as unknown as { subscription?: string | { id: string } }).subscription;
        const id = typeof subId === "string" ? subId : subId?.id;
        if (id) {
          await db.from("subscriptions").update({ status: "past_due", updated_at: new Date().toISOString() }).eq("store", "stripe").eq("external_id", id);
        }
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error("[stripe] handler failed:", event.type, (err as Error)?.message);
    // remove the ledger row so Stripe's retry can reprocess
    await db.from("webhook_events").delete().eq("source", "stripe").eq("event_id", event.id);
    return NextResponse.json({ error: "handler" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
