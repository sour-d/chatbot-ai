import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

export function hasOpenCode(): boolean {
  return Boolean(process.env.OPENCODE_API_KEY);
}
export function hasAnthropic(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}
/** True when at least one real provider is configured. */
export function hasRealProvider(): boolean {
  return hasOpenCode() || hasAnthropic();
}

/**
 * OpenCode Go / Console gateway (OpenAI-compatible).
 * Go requires `x-opencode-session` per conversation plus a client user agent.
 * Default base URL is the Go endpoint; Console pay-as-you-go is
 * https://opencode.ai/inference/openai/v1 — override with OPENCODE_BASE_URL.
 */
export function opencodeClient(sessionId?: string) {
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

/** Small utility models (memory extraction, moderation) ride the same gateway. */
export function utilityModelId(): string {
  return process.env.OPENCODE_UTILITY_MODEL ?? "claude-haiku-5-5";
}
