import { streamText } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { MODELS, pickModel, hasRealProvider, type ModelKey } from "./registry";

export interface StreamArgs {
  modelKey: ModelKey;
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
  onUsage?: (usage: { inputTokens: number; outputTokens: number; cachedInputTokens: number }) => void;
}

/**
 * Streams assistant reply text. Uses Anthropic when ANTHROPIC_API_KEY is set;
 * otherwise a scripted mock (same signature) so the slice runs without keys.
 * Prompt caching: the system prompt is the cached prefix (Claude cache_control).
 */
export function streamReply(args: StreamArgs): AsyncIterable<string> {
  const spec = MODELS[args.modelKey];
  if (spec.provider === "mock" || !hasRealProvider()) return mockStream(args);
  const anthropic = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const result = streamText({
    model: anthropic(spec.id),
    system: args.system,
    messages: args.messages,
    maxOutputTokens: 300, // companion replies are short by design
    temperature: 0.9,
    onError: () => {}, // surfaced via stream consumer
    onFinish: (evt) => {
      const u = evt.usage;
      const c = (evt as unknown as { cachedInputTokens?: number }).cachedInputTokens ?? 0;
      args.onUsage?.({
        inputTokens: u?.inputTokens ?? 0,
        outputTokens: u?.outputTokens ?? 0,
        cachedInputTokens: c,
      });
    },
  });
  return result.textStream;
}

async function* mockStream(args: StreamArgs): AsyncIterable<string> {
  yield "[mock model — set ANTHROPIC_API_KEY for real replies] ";
  const last = args.messages.at(-1)?.content ?? "";
  yield `You said: “${last.slice(0, 80)}”. I'm the placeholder persona until the key lands.`;
}

export { pickModel, MODELS, hasRealProvider };
export type { ModelKey };
