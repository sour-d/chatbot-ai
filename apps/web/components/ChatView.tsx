"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Send, Brain } from "lucide-react";
import { ChatActionsMenu } from "./ChatActionsMenu";
import { toast } from "sonner";
import type { Message } from "@repo/types";
import { FREE_DAILY_LIMIT } from "@repo/types";

interface StreamMeta { personaName: string; premium: boolean }

export function ChatView({
  conversationId, personaName, personaId, initialMessages, initialRemaining, premium,
}: {
  conversationId: string; personaName: string; personaId: string; initialMessages: Message[]; initialRemaining: number; premium: boolean;
}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [remaining, setRemaining] = useState(premium ? -1 : initialRemaining);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = endRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [messages.length, streaming]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || streaming) return;
    setDraft("");
    const clientUuid = crypto.randomUUID();
    setMessages((m) => [...m, { id: clientUuid, conversationId, role: "user", type: "text", text, createdAt: new Date().toISOString() }]);

    // persona "typing…" placeholder bubble
    const placeholderId = `stream-${clientUuid}`;
    setMessages((m) => [...m, { id: placeholderId, conversationId, role: "assistant", type: "text", text: "", createdAt: new Date().toISOString() }]);
    setStreaming(true);

    try {
      const res = await fetch(`/api/chat/${conversationId}/messages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, clientUuid }),
      });
      if (res.status === 402) {
        setMessages((m) => m.filter((x) => x.id !== placeholderId));
        toast("You're out of free messages for today", {
          description: "Upgrade to keep talking.",
          action: { label: "Upgrade", onClick: () => { window.location.href = "/upgrade"; } },
        });
        setRemaining(0);
        return;
      }
      if (res.status === 422) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        setMessages((m) => m.filter((x) => x.id !== placeholderId));
        toast(body.message ?? "She can't go there", {
          description: body.message ? undefined : "That crossed a line. Try another direction.",
        });
        return;
      }
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const evt = JSON.parse(line.slice(6)) as { t: "delta" | "meta" | "error"; text?: string; remaining?: number; message?: string };
          if (evt.t === "delta") {
            setMessages((m) => m.map((x) => (x.id === placeholderId ? { ...x, text: (x.text ?? "") + evt.text } : x)));
          } else if (evt.t === "meta" && typeof evt.remaining === "number") {
            setRemaining(evt.remaining);
          } else if (evt.t === "error") {
            toast(evt.message ?? "Something went wrong");
          }
        }
      }
    } catch {
      toast.error("Connection dropped — your message wasn't delivered.");
      setMessages((m) => m.filter((x) => x.id !== placeholderId));
    } finally {
      setStreaming(false);
      setMessages((m) => m.filter((x) => x.id !== placeholderId || x.text));
    }
  }

  const exhausted = !premium && remaining <= 0;

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center gap-3 border-b border-border bg-bg px-4 py-3">
        <a href="/chats" className="rounded-md p-1 outline-none focus-visible:ring-2 focus-visible:ring-accent" aria-label="Back to chats">←</a>
        <p className="text-base font-semibold">
          {personaName}
          <span className="ml-2 rounded-pill bg-surface-2 px-1.5 py-0.5 align-middle text-[10px] font-medium text-muted">AI</span>
        </p>
        <a
          href={`/chat/${conversationId}/memory`}
          aria-label={`What ${personaName} remembers`}
          className="ml-auto flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Brain size={15} aria-hidden /> Memory
        </a>
        <ChatActionsMenu personaId={personaId} personaName={personaName} />
        {!premium ? (
          <span className="ml-auto text-xs text-muted" aria-live="polite">
            {Math.max(remaining, 0)} of {FREE_DAILY_LIMIT} free today
          </span>
        ) : (
          <span className="ml-auto rounded-pill bg-accent-soft px-2 py-0.5 text-xs font-medium">Premium</span>
        )}
      </header>

      <div role="log" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.map((m) => (
          <motion.div
            key={m.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
          >
            <div
              className={
                m.role === "user"
                  ? "max-w-[78%] rounded-lg rounded-br-sm bg-accent-soft px-3.5 py-2.5 text-base shadow-bubble"
                  : "max-w-[78%] rounded-lg rounded-bl-sm bg-surface px-3.5 py-2.5 text-base shadow-bubble"
              }
            >
              {m.text || (m.id.startsWith("stream-") ? "…" : "")}
            </div>
          </motion.div>
        ))}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="flex items-end gap-2 border-t border-border bg-bg px-4 py-3">
        <label htmlFor="composer" className="sr-only">Message {personaName}</label>
        <textarea
          id="composer" rows={1} value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) send(e as unknown as React.FormEvent); }}
          placeholder={exhausted ? "Free messages used up today" : `Message ${personaName}`}
          disabled={exhausted}
          className="max-h-40 min-h-11 flex-1 resize-none rounded-pill bg-surface px-4 py-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50"
        />
        <button
          type="submit" disabled={!draft.trim() || streaming || exhausted}
          aria-label="Send message"
          className="flex size-11 shrink-0 items-center justify-center rounded-pill bg-accent text-on-accent outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-40"
        >
          <Send size={18} aria-hidden />
        </button>
      </form>
    </div>
  );
}
