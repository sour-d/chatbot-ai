import type Stripe from "stripe";
import { stripe } from "./stripe";
import { entitlementFor, subscriptionPeriodEnd } from "./stripe";
import { supabaseAdmin } from "./supabase-server";

/**
 * Writes one Stripe subscription into `subscriptions` + `entitlements`.
 * Used by the webhook (event-driven) and by reconcile (pull-based), so a missed
 * webhook can never strand a paying user without access.
 */
export async function applySubscriptionRecord(sub: Stripe.Subscription, userId?: string | null) {
  const db = supabaseAdmin();
  let uid = userId ?? sub.metadata?.user_id ?? null;
  if (!uid) {
    const customer = typeof sub.customer === "string" ? sub.customer : sub.customer?.id;
    if (customer) {
      const { data } = await db.from("profiles").select("id").eq("stripe_customer_id", customer).maybeSingle();
      uid = (data?.id as string) ?? null;
    }
  }
  if (!uid) return null;

  const periodEnd = subscriptionPeriodEnd(sub);
  const { tier, expiresAt } = entitlementFor(sub.status, periodEnd);
  const priceId = sub.items.data[0]?.price?.id ?? "unknown";

  await db.from("subscriptions").upsert(
    {
      user_id: uid,
      store: "stripe",
      status: sub.status,
      tier: "premium",
      product_id: priceId,
      external_id: sub.id,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      auto_renew: !sub.cancel_at_period_end,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "store,external_id" },
  );

  await db.from("entitlements").upsert(
    { user_id: uid, tier, source: "stripe", expires_at: expiresAt, updated_at: new Date().toISOString() },
    { onConflict: "user_id" },
  );

  return { userId: uid, tier };
}

/**
 * Pull-based sync: ask Stripe what this customer actually has and mirror it.
 * The safety net for missed webhooks (listener down) and the success redirect.
 */
export async function reconcileCustomer(customerId: string) {
  const list = await stripe().subscriptions.list({ customer: customerId, status: "all", limit: 10 });
  const active = list.data.find((s) => s.status === "active" || s.status === "trialing");
  if (active) return applySubscriptionRecord(active);
  return null;
}
