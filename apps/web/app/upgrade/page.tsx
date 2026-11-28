import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { getMe } from "@/lib/data";
import { supabaseServer, supabaseAdmin } from "@/lib/supabase-server";
import { isStripeConfigured } from "@/lib/stripe";
import { reconcileCustomer } from "@/lib/stripe-sync";
import { UpgradeButtons } from "@/components/UpgradeButtons";
import { RefreshStatus } from "@/components/RefreshStatus";

export const dynamic = "force-dynamic";

const BENEFITS = [
  "Unlimited messages — no daily cap",
  "Better memory: more facts, pinned forever",
  "Faster replies (priority model routing)",
  "Early access to voice notes and selfies",
];

export default async function Upgrade({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/auth/sign-in");
  let me = await getMe(auth.user.id);

  // success redirect: pull the truth from Stripe in case the webhook is delayed/missed
  if (status === "success" && me.entitlement.tier !== "premium" && isStripeConfigured()) {
    const { data: profile } = await supabaseAdmin()
      .from("profiles").select("stripe_customer_id").eq("id", auth.user.id).single();
    const customerId = profile?.stripe_customer_id as string | null;
    if (customerId) {
      await reconcileCustomer(customerId).catch(() => null);
      me = await getMe(auth.user.id);
    }
  }
  const premium = me.entitlement.tier === "premium";

  return (
    <main className="mx-auto max-w-md px-4 pb-24 pt-10">
      <a href="/discover" className="rounded p-1 text-sm text-muted outline-none focus-visible:ring-2 focus-visible:ring-accent">← Back</a>

      <header className="mt-6">
        <h1 className="text-xl font-bold">Go further with her</h1>
        <p className="mt-2 text-sm text-muted">One plan, every companion, no limits on the conversations that matter.</p>
      </header>

      {status === "success" && (
        <p className="mt-5 rounded-md bg-accent-soft p-3 text-sm">Payment received — your plan updates within a few seconds.</p>
      )}
      {status === "cancelled" && (
        <p className="mt-5 rounded-md bg-surface-2 p-3 text-sm text-muted">No charge made. You can come back anytime.</p>
      )}

      <ul className="mt-6 space-y-2.5">
        {BENEFITS.map((b) => (
          <li key={b} className="flex items-start gap-2.5 text-sm">
            <Check size={16} aria-hidden className="mt-0.5 shrink-0 text-success" /> {b}
          </li>
        ))}
      </ul>

      <div className="mt-8">
        {!isStripeConfigured() && (
          <p className="mb-4 rounded-md bg-warning/10 p-3 text-xs text-warning" role="status">
            Stripe test keys aren&apos;t configured yet. Add <code>STRIPE_SECRET_KEY</code>, price ids and
            <code> STRIPE_WEBHOOK_SECRET</code> to <code>apps/web/.env.local</code> — see SETUP.md.
          </p>
        )}
        <UpgradeButtons premium={premium} />
        {status === "success" && !premium ? <RefreshStatus /> : null}
      </div>

      {premium && (
        <p className="mt-6 rounded-md bg-surface p-3 text-sm">
          You&apos;re on Premium. Unlimited messages, deeper memory.
        </p>
      )}
    </main>
  );
}
