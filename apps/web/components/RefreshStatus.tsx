"use client";

import { useState } from "react";
import { toast } from "sonner";

/** Shown on /upgrade?status=success when the webhook hasn't landed yet. */
export function RefreshStatus() {
  const [busy, setBusy] = useState(false);
  async function refresh() {
    setBusy(true);
    try {
      const res = await fetch("/api/stripe/reconcile", { method: "POST" });
      const body = (await res.json().catch(() => ({}))) as { tier?: string };
      if (body.tier === "premium") {
        toast("Premium active");
        window.location.reload();
      } else {
        toast("Stripe hasn't confirmed the subscription yet", {
          description: "Give it a few seconds and refresh again.",
        });
      }
    } catch {
      toast.error("Couldn't check with Stripe");
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      onClick={refresh} disabled={busy}
      className="mt-3 min-h-10 w-full rounded-md bg-surface-2 text-sm font-semibold hover:opacity-90 disabled:opacity-40"
    >
      {busy ? "Checking with Stripe…" : "Refresh status"}
    </button>
  );
}
