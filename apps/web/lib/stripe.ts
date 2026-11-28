import Stripe from "stripe";

let client: Stripe | null = null;

export function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_NOT_CONFIGURED");
  if (!client) client = new Stripe(key);
  return client;
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

/** Plan -> Stripe price id (user creates products/prices in test mode). */
export function priceIdFor(plan: "monthly" | "annual"): string {
  const name = plan === "annual" ? "STRIPE_PRICE_ANNUAL" : "STRIPE_PRICE_MONTHLY";
  const id = plan === "annual" ? process.env.STRIPE_PRICE_ANNUAL : process.env.STRIPE_PRICE_MONTHLY;
  if (!id) throw new Error(`MISSING_${name}`);
  if (!id.startsWith("price_")) throw new Error(`INVALID_PRICE_ID:${name}`);
  return id;
}

/** Which subscription statuses grant premium, and until when. */
export function entitlementFor(status: Stripe.Subscription.Status, periodEndSeconds?: number | null): {
  tier: "premium" | "free";
  expiresAt: string | null;
} {
  if (status === "active" || status === "trialing") {
    return { tier: "premium", expiresAt: periodEndSeconds ? new Date(periodEndSeconds * 1000).toISOString() : null };
  }
  return { tier: "free", expiresAt: null };
}

/** Handles both older and newer Stripe API shapes for the period end. */
export function subscriptionPeriodEnd(sub: Stripe.Subscription): number | null {
  const legacy = (sub as unknown as { current_period_end?: number }).current_period_end;
  if (typeof legacy === "number") return legacy;
  const item = (sub as unknown as { items?: { data?: { current_period_end?: number }[] } }).items?.data?.[0];
  return typeof item?.current_period_end === "number" ? item.current_period_end : null;
}
