/**
 * Model registry — list prices verified Nov 2026 (replica/recon.md cost model).
 * Prices are USD per 1M tokens; cached = prompt-cache read rate.
 * Models change quarterly — this map is the single place they live.
 */
export interface ModelSpec {
  provider: "anthropic" | "mock";
  id: string;
  inPrice: number;
  outPrice: number;
  cachedPrice: number;
  /** premium-only models never serve free-tier users, even via persona override */
  premiumOnly: boolean;
}

export const MODELS = {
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

/** Route by tier + per-persona override. Premium-only models never serve the free tier. */
export function pickModel(opts: { premium: boolean; personaOverride?: string | null }): ModelKey {
  const o = opts.personaOverride;
  if (o && o in MODELS) {
    const spec = MODELS[o as ModelKey];
    if (!spec.premiumOnly || opts.premium) return o as ModelKey;
  }
  return opts.premium ? "sonnet" : "haiku";
}

export function hasRealProvider(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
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
