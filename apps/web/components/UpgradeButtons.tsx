"use client";

import { useState } from "react";
import { toast } from "sonner";

export function UpgradeButtons({ premium }: { premium: boolean }) {
  const [busy, setBusy] = useState<"monthly" | "annual" | "portal" | null>(null);

  async function go(kind: "monthly" | "annual" | "portal") {
    setBusy(kind);
    try {
      const res = await fetch(kind === "portal" ? "/api/stripe/portal" : "/api/stripe/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: kind === "portal" ? undefined : JSON.stringify({ plan: kind }),
      });
      if (res.status === 501) {
        toast("Stripe isn't configured yet", { description: "Add STRIPE_SECRET_KEY and price ids to .env.local." });
        return;
      }
      if (!res.ok) throw new Error("request failed");
      const { url } = (await res.json()) as { url?: string };
      if (url) window.location.href = url;
    } catch {
      toast.error("Could not open checkout — try again.");
    } finally {
      setBusy(null);
    }
  }

  if (premium) {
    return (
      <button
        onClick={() => go("portal")} disabled={busy !== null}
        className="min-h-11 w-full rounded-md bg-surface-2 font-semibold hover:opacity-90 disabled:opacity-40"
      >
        {busy === "portal" ? "Opening…" : "Manage subscription"}
      </button>
    );
  }

  return (
    <div className="space-y-3">
      <button
        onClick={() => go("annual")} disabled={busy !== null}
        className="relative min-h-12 w-full rounded-md bg-accent font-semibold text-on-accent hover:opacity-90 disabled:opacity-40"
      >
        <span className="absolute -top-2.5 right-3 rounded-pill bg-success px-2 py-0.5 text-xs font-medium text-white">Save 20%</span>
        {busy === "annual" ? "Opening…" : "Yearly — $94.99"}
      </button>
      <button
        onClick={() => go("monthly")} disabled={busy !== null}
        className="min-h-11 w-full rounded-md bg-surface-2 font-semibold hover:opacity-90 disabled:opacity-40"
      >
        {busy === "monthly" ? "Opening…" : "Monthly — $9.99"}
      </button>
      <p className="text-xs text-muted">Cancel anytime in one click. Test mode — no real charges.</p>
      <p className="text-xs text-muted">
        Paid plans renew automatically until cancelled; cancel in Settings → Manage subscription. Prices in USD, taxes
        may apply. <a href="/legal/terms" className="underline-offset-2 hover:underline">Terms</a> ·{" "}
        <a href="/legal/privacy" className="underline-offset-2 hover:underline">Privacy</a>. Personas are AI, not
        real people.</p>
    </div>
  );
}
