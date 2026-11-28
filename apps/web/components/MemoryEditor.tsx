"use client";

import { useState } from "react";
import { Pin, PinOff, Pencil, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";
import type { MemoryRow } from "@/lib/data";

export function MemoryEditor({ personaId, personaName, initial }: { personaId: string; personaName: string; initial: MemoryRow[] }) {
  const [memories, setMemories] = useState<MemoryRow[]>(initial);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [busy, setBusy] = useState(false);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const content = draft.trim();
    if (!content || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/memories", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ personaId, content }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "failed");
      const { memory } = (await res.json()) as { memory: MemoryRow };
      setMemories((m) => [memory, ...m]);
      setDraft("");
      toast(`${personaName} will remember that.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the memory");
    } finally {
      setBusy(false);
    }
  }

  async function update(id: string, patch: Partial<Pick<MemoryRow, "content" | "pinned">>) {
    try {
      const res = await fetch(`/api/memories/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "failed");
      const { memory } = (await res.json()) as { memory: MemoryRow };
      setMemories((m) => m.map((x) => (x.id === id ? memory : x)));
      setEditingId(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update");
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Forget this?")) return;
    try {
      const res = await fetch(`/api/memories/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("failed");
      setMemories((m) => m.filter((x) => x.id !== id));
    } catch {
      toast.error("Could not delete");
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={add} className="flex items-end gap-2">
        <div className="flex-1">
          <label htmlFor="new-memory" className="block text-sm font-medium">Something she should remember</label>
          <input
            id="new-memory" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={500}
            placeholder="My sister's name is Anya"
            className="mt-1.5 min-h-11 w-full rounded-md bg-surface px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
        </div>
        <button
          type="submit" disabled={!draft.trim() || busy}
          className="flex min-h-11 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-semibold text-on-accent disabled:opacity-40"
        >
          <Plus size={16} aria-hidden /> Add
        </button>
      </form>

      {memories.length === 0 ? (
        <p className="mt-10 text-center text-sm text-muted">
          Nothing yet. {personaName} will weave in whatever you add here.
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
          {memories.map((m) => (
            <li key={m.id} className="px-4 py-3">
              {editingId === m.id ? (
                <div>
                  <textarea
                    value={editText} onChange={(e) => setEditText(e.target.value)} rows={2} maxLength={500}
                    aria-label="Edit memory"
                    className="w-full rounded-md bg-bg px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  />
                  <div className="mt-2 flex gap-2">
                    <button onClick={() => update(m.id, { content: editText })} className="rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent">Save</button>
                    <button onClick={() => setEditingId(null)} className="rounded-md bg-surface-2 px-3 py-1.5 text-xs">Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <p className="min-w-0 flex-1 text-sm">{m.content}</p>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      onClick={() => update(m.id, { pinned: !m.pinned })}
                      aria-label={m.pinned ? "Unpin memory" : "Pin memory"} aria-pressed={m.pinned}
                      className="rounded-md p-1.5 text-muted outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      {m.pinned ? <Pin size={15} aria-hidden /> : <PinOff size={15} aria-hidden />}
                    </button>
                    <button
                      onClick={() => { setEditingId(m.id); setEditText(m.content); }}
                      aria-label="Edit memory"
                      className="rounded-md p-1.5 text-muted outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <Pencil size={15} aria-hidden />
                    </button>
                    <button
                      onClick={() => remove(m.id)}
                      aria-label="Delete memory"
                      className="rounded-md p-1.5 text-danger outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <Trash2 size={15} aria-hidden />
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
