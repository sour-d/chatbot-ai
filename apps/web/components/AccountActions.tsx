"use client";

import { useState } from "react";
import { toast } from "sonner";

export function AccountActions() {
  const [busy, setBusy] = useState(false);

  async function deleteAccount() {
    if (!window.confirm("Delete your account and all conversations? This cannot be undone.")) return;
    setBusy(true);
    try {
      const res = await fetch("/api/me/delete", { method: "DELETE" });
      if (!res.ok) throw new Error("failed");
      window.location.href = "/auth/sign-in";
    } catch {
      toast.error("Could not delete the account. Try again or contact support.");
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 space-y-3">
      <a
        href="/api/me/export"
        className="flex min-h-11 items-center justify-center rounded-md bg-surface-2 text-sm font-semibold hover:opacity-90"
      >
        Export my data
      </a>
      <button
        onClick={deleteAccount} disabled={busy}
        className="min-h-11 w-full rounded-md border border-danger/40 text-sm font-semibold text-danger hover:bg-surface disabled:opacity-40"
      >
        {busy ? "Deleting…" : "Delete account"}
      </button>
      <p className="text-xs text-muted">
        Export gives you every message, memory and subscription record as JSON. Deletion removes your account and
        conversations within 30 days (billing records retained as required by law).
      </p>
    </div>
  );
}
