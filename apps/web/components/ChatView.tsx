"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Send, Brain, Lock, ImagePlus, ArrowRight } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import type { Message } from "@repo/types";
import { FREE_DAILY_LIMIT } from "@repo/types";
import { ChatActionsMenu } from "./ChatActionsMenu";
import { Avatar, Badge } from "./ui";

function time(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function ChatView({
  conversationId, personaName, personaId, personaAvatarUrl, initialMessages, initialRemaining, premium,
}: {
  conversationId: string; personaName: string; personaId: string; personaAvatarUrl?: string | null;
  initialMessages: Message[]; initialRemaining: number; premium: boolean;
}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [remaining, setRemaining] = useState(premium ? -1 : initialRemaining);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [uploading, setUploading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = endRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [messages.length, streaming]);

  const exhausted = !premium && remaining <= 0;
  const lockedCount = messages.filter((m) => m.locked).length;
  const showPaywall = exhausted || lockedCount > 0;

  async function send(e: React.FormEvent, imageUrl?: string) {
    e.preventDefault();
    const text = draft.trim();
    if ((!text && !imageUrl) || streaming) return;
    if (exhausted) return;
    setDraft("");
    const clientUuid = crypto.randomUUID();
    const localImage = imageUrl ?? null;
    setMessages((m) => [
      ...m,
      { id: clientUuid, conversationId, role: "user", type: localImage ? "photo" : "text", text: text || null, imageUrl: localImage, createdAt: new Date().toISOString() },
    ]);
    const placeholderId = `stream-${clientUuid}`;
    setMessages((m) => [...m, { id: placeholderId, conversationId, role: "assistant", type: "text", text: "", createdAt: new Date().toISOString() }]);
    setStreaming(true);

    try {
      const res = await fetch(`/api/chat/${conversationId}/messages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, clientUuid, imageUrl }),
      });

      if (res.status === 402) {
        const body = (await res.json().catch(() => ({}))) as { teasers?: { id: string; text: string; type: "text" | "photo" }[] };
        setMessages((m) => [
          ...m.filter((x) => x.id !== placeholderId && x.id !== clientUuid),
          ...(body.teasers ?? []).map((t) => ({
            id: t.id, conversationId, role: "assistant" as const, type: t.type,
            text: t.text, locked: true, createdAt: new Date().toISOString(),
          })),
        ]);
        setDraft(text); // don't lose what they tried to send
        setRemaining(0);
        return;
      }
      if (res.status === 422) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        setMessages((m) => m.filter((x) => x.id !== placeholderId));
        toast(body.message ?? "She can't go there", { description: body.message ? undefined : "That crossed a line. Try another direction." });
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
          const evt = JSON.parse(line.slice(6)) as { t: "delta" | "meta" | "part" | "error"; text?: string; remaining?: number; message?: string; index?: number };
          if (evt.t === "part") {
            // new text in the burst: start a fresh bubble unless the current one is empty
            setMessages((m) => {
              const last = m[m.length - 1];
              if (last && last.id.startsWith("stream-") && !last.text) return m;
              return [...m, {
                id: `stream-${clientUuid}-${evt.index ?? m.length}`,
                conversationId, role: "assistant" as const, type: "text" as const,
                text: "", createdAt: new Date().toISOString(),
              }];
            });
          } else if (evt.t === "delta") {
            setMessages((m) => {
              const last = m[m.length - 1];
              if (!last || !last.id.startsWith("stream-")) return m;
              return m.map((x) => (x.id === last.id ? { ...x, text: (x.text ?? "") + evt.text } : x));
            });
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

  async function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error("Image must be under 5 MB"); return; }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload/image", { method: "POST", body: form });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? "Upload failed");
      }
      const { url } = (await res.json()) as { url: string };
      await send({ preventDefault: () => {} } as React.FormEvent, url);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="mx-auto flex h-dvh max-w-3xl flex-col bg-bg">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-border/70 bg-bg/85 px-4 py-2.5 backdrop-blur">
        <Link href="/chats" aria-label="Back to chats" className="rounded-full p-1.5 text-muted outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent">
          <ArrowRight size={18} className="rotate-180" aria-hidden />
        </Link>
        <Avatar name={personaName} url={personaAvatarUrl} size={36} />
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 truncate text-base font-semibold">
            {personaName}
            <Badge>AI</Badge>
          </p>
          <p className="text-[11px] text-muted">
            {showPaywall ? "Replies paused — unlock to continue" : "AI persona"}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <Link
            href={`/chat/${conversationId}/memory`}
            aria-label={`What ${personaName} remembers`}
            className="flex items-center gap-1.5 rounded-pill px-2.5 py-1.5 text-xs text-muted outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Brain size={14} aria-hidden /> <span className="hidden sm:inline">Memory</span>
          </Link>
          <ChatActionsMenu personaId={personaId} personaName={personaName} />
          {premium ? (
            <Badge tone="premium">Premium</Badge>
          ) : (
            <span className="rounded-pill bg-surface-2 px-2.5 py-1 text-[11px] text-muted" aria-live="polite">
              {Math.max(remaining, 0)}/{FREE_DAILY_LIMIT}
            </span>
          )}
        </div>
      </header>

      <div role="log" aria-live="polite" className="chat-canvas flex-1 overflow-y-auto px-4 py-5">
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const firstOfGroup = !prev || prev.role !== m.role;
          if (m.locked) {
            return (
              <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-3 flex items-end gap-2">
                <Avatar name={personaName} url={personaAvatarUrl} size={28} />
                <div className="max-w-[78%] overflow-hidden rounded-2xl rounded-bl-md border border-accent/30 bg-surface shadow-bubble">
                  {m.type === "photo" ? (
                    <div className="relative h-40 w-64 bg-gradient-to-br from-accent/70 to-accent/30">
                      <div className="absolute inset-0 flex items-center justify-center"><Lock size={22} className="text-white/90" /></div>
                    </div>
                  ) : (
                    <p className="px-4 py-3 text-[15px] blur-[5px] select-none" aria-label="Locked message">{m.text}</p>
                  )}
                  <div className="flex items-center justify-between gap-3 border-t border-border/60 px-3 py-2">
                    <span className="text-[11px] text-muted">Locked — she sent this after your free messages</span>
                    <Link href="/upgrade" className="rounded-pill bg-accent px-3 py-1 text-[11px] font-semibold text-on-accent">
                      Unlock
                    </Link>
                  </div>
                </div>
              </motion.div>
            );
          }
          return (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"} ${firstOfGroup ? "mt-4" : "mt-1"} items-end gap-2`}
            >
              {m.role === "assistant" ? (
                firstOfGroup ? <Avatar name={personaName} url={personaAvatarUrl} size={28} /> : <span className="w-7" aria-hidden />
              ) : null}
              <div
                className={
                  m.role === "user"
                    ? "max-w-[78%] rounded-2xl rounded-br-md bg-accent-soft px-3.5 py-2.5 text-[15px] shadow-bubble"
                    : "max-w-[78%] rounded-2xl rounded-bl-md border border-border/70 bg-surface px-3.5 py-2.5 text-[15px] shadow-bubble"
                }
              >
                {m.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.imageUrl} alt="Photo you sent" className="mb-1.5 max-h-64 rounded-md object-cover" />
                ) : null}
                {m.text || (m.id.startsWith("stream-") ? <Typing /> : "")}
                <span className={`mt-1 block text-right text-[10px] ${m.role === "user" ? "text-muted" : "text-muted/70"}`}>
                  {time(m.createdAt)}
                </span>
              </div>
            </motion.div>
          );
        })}
        <div ref={endRef} />
      </div>

      {showPaywall ? (
        <div className="border-t border-border/70 bg-surface px-4 py-3">
          <div className="mx-auto flex max-w-2xl flex-col gap-2 rounded-2xl border border-accent/30 bg-accent-soft p-3 sm:flex-row sm:items-center">
            <p className="flex-1 text-sm">
              <strong>{lockedCount > 0 ? `${lockedCount} message${lockedCount > 1 ? "s" : ""} waiting` : "You're out of free messages"}</strong>
              <span className="block text-xs text-muted">Unlock them and keep the conversation going — no daily cap.</span>
            </p>
            <Link href="/upgrade" className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-accent px-4 text-sm font-semibold text-on-accent">
              See plans <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
        </div>
      ) : null}

      <form onSubmit={send} className="border-t border-border/70 bg-bg px-3 py-3">
        <div className="mx-auto flex max-w-2xl items-end gap-2">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pickPhoto} aria-label="Attach a photo" />
          <button
            type="button" disabled={exhausted || uploading || streaming}
            onClick={() => fileRef.current?.click()}
            aria-label="Attach a photo"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted outline-none transition-colors hover:bg-surface disabled:opacity-40"
          >
            <ImagePlus size={19} aria-hidden />
          </button>
          <label htmlFor="composer" className="sr-only">Message {personaName}</label>
          <textarea
            id="composer" rows={1} value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) send(e as unknown as React.FormEvent); }}
            placeholder={exhausted ? "Free messages used up — unlock to keep talking" : `Message ${personaName}`}
            disabled={exhausted}
            className="max-h-40 min-h-11 flex-1 resize-none rounded-2xl border border-border bg-surface px-4 py-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
          />
          <button
            type="submit" disabled={(!draft.trim() && !uploading) || streaming || exhausted || uploading}
            aria-label="Send message"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent outline-none transition-transform hover:brightness-105 active:scale-95 disabled:opacity-40"
          >
            <Send size={18} aria-hidden />
          </button>
        </div>
      </form>
    </div>
  );
}

function Typing() {
  return (
    <span className="inline-flex items-center gap-1 py-1" aria-label="typing">
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${i * 120}ms` }} />
      ))}
    </span>
  );
}
