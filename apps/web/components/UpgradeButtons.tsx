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
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <p className="text-base font-semibold">Your plan</p>
        <p className="mt-1 text-sm text-muted">Premium · renews automatically · cancel anytime in the portal.</p>
        <button
          onClick={() => go("portal")} disabled={busy !== null}
          className="mt-4 min-h-11 w-full rounded-md bg-surface-2 font-semibold hover:brightness-[.98] disabled:opacity-40"
        >
          {busy === "portal" ? "Opening…" : "Manage subscription"}
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="relative order-1 rounded-2xl border-2 border-accent bg-surface p-5 shadow-pop sm:order-2">
        <span className="absolute -top-3 left-5 rounded-pill bg-accent px-2.5 py-0.5 text-[11px] font-bold text-on-accent">
          2 months free
        </span>
        <p className="text-sm font-semibold text-muted">Yearly</p>
        <p className="mt-1 text-3xl font-bold tracking-tight">$94.99</p>
        <p className="text-xs text-muted">$7.92/month · billed once</p>
        <button
          onClick={() => go("annual")} disabled={busy !== null}
          className="mt-4 min-h-12 w-full rounded-md bg-accent font-semibold text-on-accent hover:brightness-105 disabled:opacity-40"
        >
          {busy === "annual" ? "Opening…" : "Unlock everything"}
        </button>
        <p className="mt-3 text-center text-[11px] text-muted">Cancel in one click. Test mode — no real charge.</p>
      </div>

      <div className="order-2 rounded-2xl border border-border bg-surface p-5 shadow-card sm:order-1">
        <p className="text-sm font-semibold text-muted">Monthly</p>
        <p className="mt-1 text-3xl font-bold tracking-tight">$9.99</p>
        <p className="text-xs text-muted">billed monthly</p>
        <button
          onClick={() => go("monthly")} disabled={busy !== null}
          className="mt-4 min-h-11 w-full rounded-md bg-surface-2 font-semibold hover:brightness-[.98] disabled:opacity-40"
        >
          {busy === "monthly" ? "Opening…" : "Go monthly"}
        </button>
        <ul className="mt-4 space-y-1.5 text-xs text-muted">
          <li>· Unlimited messages</li>
          <li>· Deeper memory, pinned facts</li>
          <li>· Priority replies</li>
        </ul>
      </div>
    </div>
  );
}
