"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";

const REASONS = [
  ["harassment", "Harassment or hate"],
  ["sexual_minors", "Sexual content involving minors"],
  ["self_harm", "Self-harm or suicide encouragement"],
  ["illegal", "Illegal activity"],
  ["other", "Something else"],
] as const;

export function ChatActionsMenu({ personaId, personaName }: { personaId: string; personaName: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<string>("harassment");
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ personaId, reason, detail }),
      });
      if (!res.ok) throw new Error("failed");
      dialogRef.current?.close();
      setDetail("");
      toast("Report sent", { description: "We'll review it. Thank you." });
    } catch {
      toast.error("Could not send the report");
    } finally {
      setBusy(false);
    }
  }

  async function block() {
    if (!window.confirm(`Block ${personaName}? You won't see or chat with them again.`)) return;
    try {
      const res = await fetch("/api/blocks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ personaId }),
      });
      if (!res.ok) throw new Error("failed");
      window.location.href = "/chats";
    } catch {
      toast.error("Could not block — try again");
    }
  }

  return (
    <>
      <details className="relative">
        <summary
          aria-label="More actions"
          className="flex cursor-pointer list-none items-center rounded-md px-2 py-1 text-base leading-none text-muted outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-details-marker]:hidden"
        >
          ⋯
        </summary>
        <div className="absolute right-0 z-20 mt-1 w-48 rounded-md border border-border bg-bg p-1 shadow-pop">
          <button
            onClick={() => dialogRef.current?.showModal()}
            className="w-full rounded-sm px-3 py-2 text-left text-sm hover:bg-surface"
          >
            Report conversation
          </button>
          <button
            onClick={block}
            className="w-full rounded-sm px-3 py-2 text-left text-sm text-danger hover:bg-surface"
          >
            Block {personaName}
          </button>
        </div>
      </details>

      <dialog
        ref={dialogRef}
        className="w-full max-w-sm rounded-lg border border-border bg-bg p-0 text-text shadow-pop backdrop:bg-overlay"
      >
        <form onSubmit={submitReport} className="space-y-4 p-5">
          <div>
            <h2 className="text-base font-semibold">Report {personaName}</h2>
            <p className="mt-1 text-xs text-muted">Reports are reviewed. For emergencies, contact local services.</p>
          </div>
          <div>
            <label htmlFor="report-reason" className="block text-sm font-medium">Reason</label>
            <select
              id="report-reason" value={reason} onChange={(e) => setReason(e.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-md bg-surface px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {REASONS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="report-detail" className="block text-sm font-medium">Details (optional)</label>
            <textarea
              id="report-detail" rows={3} value={detail} maxLength={1000}
              onChange={(e) => setDetail(e.target.value)}
              className="mt-1.5 w-full rounded-md bg-surface px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button" onClick={() => dialogRef.current?.close()}
              className="min-h-10 rounded-md bg-surface-2 px-4 text-sm font-medium"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy}
              className="min-h-10 rounded-md bg-accent px-4 text-sm font-semibold text-on-accent disabled:opacity-40">
              {busy ? "Sending…" : "Send report"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
