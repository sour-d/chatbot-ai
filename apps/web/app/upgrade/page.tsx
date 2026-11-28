import { redirect } from "next/navigation";
import { Check, Lock, Sparkles } from "lucide-react";
import { getMe } from "@/lib/data";
import { supabaseServer, supabaseAdmin } from "@/lib/supabase-server";
import { isStripeConfigured } from "@/lib/stripe";
import { reconcileCustomer } from "@/lib/stripe-sync";
import { UpgradeButtons } from "@/components/UpgradeButtons";
import { RefreshStatus } from "@/components/RefreshStatus";

export const dynamic = "force-dynamic";

const BENEFITS = [
  ["Unlimited messages", "No daily cap, no waiting, no locked replies."],
  ["Deeper memory", "More facts kept, pinned forever, recalled naturally."],
  ["Priority replies", "Faster model routing when it matters."],
  ["Early access", "Voice notes, photos and new personas first."],
];

export default async function Upgrade({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/auth/sign-in");
  let me = await getMe(auth.user.id);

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
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-4">
      <a href="/chats" className="rounded p-1 text-sm text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-accent">← Back</a>

      <section className="mt-4 overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8">
        <p className="inline-flex items-center gap-1.5 rounded-pill bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-text">
          <Sparkles size={12} aria-hidden /> Kithra Premium
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
          {premium ? "You're on Premium" : "Keep the conversation going"}
        </h1>
        <p className="mt-2 max-w-lg text-sm text-muted sm:text-base">
          One plan for every conversation. No daily cap, deeper memory, and the messages she sends after your free
          ones stay open instead of locked.
        </p>
      </section>

      {status === "success" && (
        <p className="mt-4 rounded-md bg-accent-soft p-3 text-sm">Payment received — your plan updates within a few seconds.</p>
      )}
      {status === "cancelled" && (
        <p className="mt-4 rounded-md bg-surface-2 p-3 text-sm text-muted">No charge made. You can come back anytime.</p>
      )}

      <div className="mt-6">
        <UpgradeButtons premium={premium} />
        {status === "success" && !premium ? <RefreshStatus /> : null}
      </div>

      {!isStripeConfigured() && (
        <p className="mt-4 rounded-md bg-warning/10 p-3 text-xs text-warning" role="status">
          Stripe test keys aren&apos;t configured. Add <code>STRIPE_SECRET_KEY</code>, price ids and
          <code> STRIPE_WEBHOOK_SECRET</code> to <code>apps/web/.env.local</code> — see SETUP.md.
        </p>
      )}

      <section className="mt-8 grid gap-3 sm:grid-cols-2">
        {BENEFITS.map(([title, body]) => (
          <div key={title} className="rounded-2xl border border-border bg-surface p-4 shadow-card">
            <p className="flex items-center gap-2 text-sm font-semibold"><Check size={15} className="text-success" aria-hidden />{title}</p>
            <p className="mt-1 text-sm text-muted">{body}</p>
          </div>
        ))}
      </section>

      <section className="mt-6 flex items-start gap-3 rounded-2xl bg-surface-2 p-4 text-sm text-muted">
        <Lock size={16} className="mt-0.5 shrink-0" aria-hidden />
        <p>
          Cancel anytime in Settings → Manage subscription. Paid plans renew automatically until cancelled. Prices in USD;
          taxes may apply. AI personas, 18+ only.{" "}
          <a href="/legal/terms" className="underline underline-offset-2">Terms</a> ·{" "}
          <a href="/legal/privacy" className="underline underline-offset-2">Privacy</a>
        </p>
      </section>
    </main>
  );
}
