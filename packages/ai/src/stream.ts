import { generateText, streamText } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { hasAnthropic, hasOpenCode, hasRealProvider, opencodeClient } from "./client";
import { MODELS, type ModelKey } from "./registry";

export interface StreamArgs {
  modelKey: ModelKey;
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
  /** stable per-conversation id — required by OpenCode Go as `x-opencode-session` */
  sessionId?: string;
  onUsage?: (usage: { inputTokens: number; outputTokens: number; cachedInputTokens: number }) => void;
  onError?: (message: string) => void;
}

/**
 * Streams assistant reply text through the configured provider.
 * OpenCode Gateway = OpenAI-compatible (Go keys work here).
 * Anthropic direct is the fallback; a scripted mock keeps the slice demoable
 * when no key is configured (clearly labelled in the stream).
 */
export function streamReply(args: StreamArgs): AsyncIterable<string> {
  const spec = MODELS[args.modelKey];
  if (spec.provider === "mock" || !hasRealProvider()) return mockStream(args);

  const model =
    spec.provider === "opencode"
      ? opencodeClient(args.sessionId)(spec.id)
      : createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY })(spec.id);

  const result = streamText({
    model,
    system: args.system,
    messages: args.messages,
    maxOutputTokens: 300, // companion replies are short by design
    temperature: 0.9,
    onError: ({ error }) => {
      const e = error as { message?: string; responseBody?: string };
      args.onError?.(e?.responseBody ?? e?.message ?? String(error));
    },
    onFinish: (evt) => {
      const u = evt.usage as unknown as { inputTokens?: number; outputTokens?: number; cachedInputTokens?: number } | undefined;
      args.onUsage?.({
        inputTokens: u?.inputTokens ?? 0,
        outputTokens: u?.outputTokens ?? 0,
        cachedInputTokens: u?.cachedInputTokens ?? 0,
      });
    },
  });
  return result.textStream;
}

async function* mockStream(args: StreamArgs): AsyncIterable<string> {
  yield "[mock model — set OPENCODE_API_KEY (Go) or ANTHROPIC_API_KEY for real replies] ";
  const last = args.messages.at(-1)?.content ?? "";
  yield `You said: “${last.slice(0, 80)}”. I'm the placeholder persona until the key lands.`;
}

/** Non-streaming generation, split into separate texts for burst delivery. */
export async function generateReply(args: {
  modelKey: ModelKey;
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
  sessionId?: string;
}): Promise<{ text: string; usage: { inputTokens: number; outputTokens: number; cachedInputTokens: number } | null; error: string | null }> {
  const spec = MODELS[args.modelKey];
  if (spec.provider === "mock" || !hasRealProvider()) {
    return {
      text: `[mock] ${args.messages.at(-1)?.content?.slice(0, 60) ?? ""} || placeholder persona`,
      usage: null,
      error: null,
    };
  }
  const model = spec.provider === "opencode"
    ? opencodeClient(args.sessionId)(spec.id)
    : createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY })(spec.id);

  try {
    const res = await generateText({
      model,
      system: args.system,
      messages: args.messages,
      maxOutputTokens: 220, // human-length texts, not essays
      temperature: 0.95,
    });
    const u = res.usage as unknown as { inputTokens?: number; outputTokens?: number; cachedInputTokens?: number } | undefined;
    return {
      text: res.text,
      usage: { inputTokens: u?.inputTokens ?? 0, outputTokens: u?.outputTokens ?? 0, cachedInputTokens: u?.cachedInputTokens ?? 0 },
      error: null,
    };
  } catch (err) {
    const e = err as { message?: string; responseBody?: string };
    return { text: "", usage: null, error: e?.responseBody ?? e?.message ?? String(err) };
  }
}

export type { ModelKey };
