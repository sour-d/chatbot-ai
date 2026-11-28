/**
 * Model registry — the single place models and their list prices live.
 * Prices are USD per 1M tokens; cached = cache-read rate.
 * Verified Nov 2026: Anthropic docs + OpenCode Console pricing (opencode.ai/console/zen).
 *
 * Providers:
 *  - "opencode": OpenCode Console gateway (OpenAI-compatible for all text models).
 *    Works with an OpenCode Go subscription key from external apps.
 *  - "anthropic": direct Anthropic API.
 *  - "mock": no-key fallback so the slice stays demoable.
 */
export type Provider = "opencode" | "anthropic" | "mock";

export interface ModelSpec {
  provider: Provider;
  id: string;
  inPrice: number;
  outPrice: number;
  cachedPrice: number;
  /** premium-only models never serve free-tier users, even via persona override */
  premiumOnly: boolean;
}

export const MODELS = {
  // --- OpenCode Go (subscription) — Haiku 5.5 is included; cheapest per token
  "oc-haiku": {
    provider: "opencode",
    id: "claude-haiku-5-5",
    inPrice: 0.1,
    outPrice: 0.5,
    cachedPrice: 0.01,
    premiumOnly: false,
  },
  // --- OpenCode Console pay-as-you-go (needs credits) — kept for later
  "oc-gemini-flash": {
    provider: "opencode",
    id: "gemini-3.5-flash",
    inPrice: 1.5,
    outPrice: 9.0,
    cachedPrice: 0.15,
    premiumOnly: false,
  },
  "oc-gemini-lite": {
    provider: "opencode",
    id: "gemini-3.5-flash-lite",
    inPrice: 0.3,
    outPrice: 2.5,
    cachedPrice: 0.03,
    premiumOnly: false,
  },
  "oc-deepseek-flash": {
    provider: "opencode",
    id: "deepseek-v4.1-flash", // 60% off, limited time
    inPrice: 0.12,
    outPrice: 0.48,
    cachedPrice: 0.0024,
    premiumOnly: false,
  },
  // --- Anthropic direct
  haiku: {
    provider: "anthropic",
    id: "claude-haiku-5-5",
    inPrice: 0.1,
    outPrice: 0.5,
    cachedPrice: 0.01,
    premiumOnly: false,
  },
  sonnet: {
    provider: "anthropic",
    id: "claude-sonnet-5-5",
    inPrice: 2.0,
    outPrice: 10.0,
    cachedPrice: 0.1,
    premiumOnly: true,
  },
  mock: { provider: "mock", id: "mock", inPrice: 0, outPrice: 0, cachedPrice: 0, premiumOnly: false },
} as const satisfies Record<string, ModelSpec>;

export type ModelKey = keyof typeof MODELS;

function hasOpenCode(): boolean {
  return Boolean(process.env.OPENCODE_API_KEY);
}
function hasAnthropic(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/** True when at least one real provider is configured. */
export function hasRealProvider(): boolean {
  return hasOpenCode() || hasAnthropic();
}

/**
 * Route by tier + per-persona override, honouring which provider is configured.
 * OpenCode (Go) wins when its key exists; Anthropic is the fallback; else mock.
 * Premium-only models never serve the free tier.
 */
export function pickModel(opts: { premium: boolean; personaOverride?: string | null }): ModelKey {
  const o = opts.personaOverride;
  if (o && o in MODELS) {
    const spec = MODELS[o as ModelKey];
    if (!spec.premiumOnly || opts.premium) return o as ModelKey;
  }
  if (hasOpenCode()) {
    // Default: Claude Haiku 5.5 (cheapest credible companion model, included in Go).
    // Override per tier via OPENCODE_MODEL_FREE / OPENCODE_MODEL_PREMIUM.
    const free = (process.env.OPENCODE_MODEL_FREE ?? "oc-haiku") as ModelKey;
    const premium = (process.env.OPENCODE_MODEL_PREMIUM ?? "oc-haiku") as ModelKey;
    return opts.premium ? premium : free;
  }
  if (hasAnthropic()) return opts.premium ? "sonnet" : "haiku";
  return "mock";
}

/** System prompt: persona spec + memory + the non-negotiables. */
export function assembleSystemPrompt(personaSpec: string, memories: string[]): string {
  const memoryBlock =
    memories.length > 0
      ? `\nThings you remember about her (weave in naturally, never recite):\n${memories.map((m) => `- ${m}`).join("\n")}`
      : "";
  return `${personaSpec}${memoryBlock}\nHard rules: stay in character; replies are short (1-3 sentences); no mentions of being an AI; keep everything kind, legal and 18+ safe; if pushed toward minors/non-consent/illegal content, decline briefly in character and redirect.`;
}

/** Cost of one reply in micro-USD (1 micro = $0.000001). Uses provider usage, not estimates. */
export function replyCostMicros(
  model: ModelSpec,
  usage: { inputTokens?: number; outputTokens?: number; cachedInputTokens?: number },
): number {
  const inTok = usage.inputTokens ?? 0;
  const outTok = usage.outputTokens ?? 0;
  const cached = usage.cachedInputTokens ?? 0;
  const uncached = Math.max(inTok - cached, 0);
  const usd =
    (uncached / 1e6) * model.inPrice + (cached / 1e6) * model.cachedPrice + (outTok / 1e6) * model.outPrice;
  return Math.round(usd * 1e6);
}
