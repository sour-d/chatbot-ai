import { API_URL, supabase } from "./supabase";

async function authHeader(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { authorization: `Bearer ${token}` } : {};
}

export async function startConversation(personaId: string): Promise<{ id: string }> {
  const res = await fetch(`${API_URL}/api/conversations`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(await authHeader()) },
    body: JSON.stringify({ personaId }),
  });
  if (!res.ok) throw new Error(`conversation ${res.status}`);
  const json = (await res.json()) as { conversation: { id: string } };
  return json.conversation;
}

export interface MemoryRow { id: string; content: string; pinned: boolean; updatedAt?: string }

export async function listMemories(personaId: string): Promise<MemoryRow[]> {
  const res = await fetch(`${API_URL}/api/memories?personaId=${personaId}`, { headers: await authHeader() });
  if (!res.ok) throw new Error("memories");
  return ((await res.json()) as { memories: MemoryRow[] }).memories;
}

export async function addMemory(personaId: string, content: string): Promise<MemoryRow> {
  const res = await fetch(`${API_URL}/api/memories`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(await authHeader()) },
    body: JSON.stringify({ personaId, content }),
  });
  if (!res.ok) throw new Error("add memory");
  return ((await res.json()) as { memory: MemoryRow }).memory;
}

export async function patchMemory(id: string, patch: { content?: string; pinned?: boolean }): Promise<MemoryRow> {
  const res = await fetch(`${API_URL}/api/memories/${id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json", ...(await authHeader()) },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error("update memory");
  return ((await res.json()) as { memory: MemoryRow }).memory;
}

export async function deleteMemory(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/memories/${id}`, { method: "DELETE", headers: await authHeader() });
  if (!res.ok) throw new Error("delete memory");
}

export async function reportPersona(personaId: string, reason: string, detail?: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/reports`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(await authHeader()) },
    body: JSON.stringify({ personaId, reason, detail }),
  });
  if (!res.ok) throw new Error("report");
}

export async function blockPersona(personaId: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/blocks`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(await authHeader()) },
    body: JSON.stringify({ personaId }),
  });
  if (!res.ok) throw new Error("block");
}

export interface StreamHandlers {
  onMeta?: (m: { remaining: number }) => void;
  onDelta: (text: string) => void;
  onDone: (m: { messageId: string | null; remaining: number }) => void;
  onError: (message: string) => void;
  onPaywall?: () => void;
}

/**
 * SSE over XMLHttpRequest — React Native's fetch has no ReadableStream,
 * but XHR onprogress delivers chunks reliably on device.
 */
export async function streamMessage(args: {
  conversationId: string;
  text: string;
  clientUuid: string;
  handlers: StreamHandlers;
}): Promise<void> {
  const headers = await authHeader();
  const xhr = new XMLHttpRequest();
  xhr.open("POST", `${API_URL}/api/chat/${args.conversationId}/messages`);
  xhr.setRequestHeader("content-type", "application/json");
  if (headers.authorization) xhr.setRequestHeader("authorization", headers.authorization);

  let seen = 0;
  let buffer = "";

  const parse = () => {
    const chunk = xhr.responseText.slice(seen);
    seen = xhr.responseText.length;
    buffer += chunk;
    let idx: number;
    while ((idx = buffer.indexOf("\n\n")) >= 0) {
      const event = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      if (!event.startsWith("data: ")) continue;
      try {
        const evt = JSON.parse(event.slice(6)) as {
          t: "meta" | "delta" | "done" | "error";
          text?: string; remaining?: number; messageId?: string | null; message?: string;
        };
        if (evt.t === "meta" && typeof evt.remaining === "number") args.handlers.onMeta?.({ remaining: evt.remaining });
        else if (evt.t === "delta" && evt.text) args.handlers.onDelta(evt.text);
        else if (evt.t === "done") args.handlers.onDone({ messageId: evt.messageId ?? null, remaining: evt.remaining ?? 0 });
        else if (evt.t === "error") args.handlers.onError(evt.message ?? "something went wrong");
      } catch {
        /* partial JSON — wait for more */
      }
    }
  };

  xhr.onprogress = parse;
  xhr.onload = () => {
    if (xhr.status === 402) { args.handlers.onPaywall?.(); return; }
    if (xhr.status === 422) { args.handlers.onError("That message can't be sent here."); return; }
    if (xhr.status === 403) { args.handlers.onError("You blocked this person."); return; }
    parse();
    if (xhr.status >= 400) args.handlers.onError(`HTTP ${xhr.status}`);
  };
  xhr.onerror = () => args.handlers.onError("Network error — check your connection.");

  xhr.send(JSON.stringify({ text: args.text, clientUuid: args.clientUuid }));
}
