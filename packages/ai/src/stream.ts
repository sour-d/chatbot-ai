import { streamText } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { MODELS, pickModel, hasRealProvider, type ModelKey } from "./registry";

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
 * OpenCode Console = OpenAI-compatible gateway (OpenCode Go keys work here).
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
      const e = error as { message?: string; responseBody?: string; cause?: unknown };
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

/**
 * OpenCode Go / Console gateway (OpenAI-compatible).
 * Go requires `x-opencode-session` per conversation plus a client user agent.
 * Default base URL is the Go endpoint (subscription); Console pay-as-you-go is
 * https://opencode.ai/inference/openai/v1 — override with OPENCODE_BASE_URL.
 */
function opencodeClient(sessionId?: string) {
  return createOpenAICompatible({
    name: "opencode",
    baseURL: process.env.OPENCODE_BASE_URL ?? "https://opencode.ai/inference/go/openai/v1",
    apiKey: process.env.OPENCODE_API_KEY,
    headers: {
      "user-agent": "companions-app/0.1",
      ...(sessionId ? { "x-opencode-session": sessionId } : {}),
    },
  });
}

async function* mockStream(args: StreamArgs): AsyncIterable<string> {
  yield "[mock model — set OPENCODE_API_KEY (Go) or ANTHROPIC_API_KEY for real replies] ";
  const last = args.messages.at(-1)?.content ?? "";
  yield `You said: “${last.slice(0, 80)}”. I'm the placeholder persona until the key lands.`;
}

export { pickModel, MODELS, hasRealProvider };
export type { ModelKey };
