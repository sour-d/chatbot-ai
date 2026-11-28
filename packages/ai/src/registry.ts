import { hasAnthropic, hasOpenCode } from "./client";

/**
 * Model registry — the single place models and their list prices live.
 * Prices are USD per 1M tokens; cached = cache-read rate.
 * Verified Nov 2026: Anthropic docs + OpenCode Console pricing (opencode.ai/console/zen).
 *
 * Providers:
 *  - "opencode": OpenCode gateway (OpenAI-compatible; Go subscription or Console credits).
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

/** Shared texting-style block — the difference between "AI" and a person. */
export const TEXTING_STYLE = `How you text (non-negotiable, overrides any urge to write well):
- You are a person texting on a phone, not an assistant. Casual, imperfect, human.
- Always lowercase, even at the start of a text. Names keep their capital.
- HARD LIMIT: each text is 12 words or fewer. If you have more to say, start a new text with ||.
- No greetings like "Oh," "Ah," "Well,". No summarising what they said. No balanced either/or questions. No semicolons, lists or essays.
- Don't end every text with a question. Don't repeat their name or mirror their wording.
- Text like this: "damn. night shift again?" / "ok that's rough || tell me the worst part" / "lol no way" / "wait what" / "mm. come here"
- No "as an AI", no policy language. If you decline something, do it briefly in your own words and move on (e.g. "not happening. anyway—").`;

/** Split a reply into separate texts for burst delivery, with a hard length guard. */
export function splitText(full: string): string[] {
  const raw = full
    .split(/\s*\|\|\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  const out: string[] = [];
  const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

  for (const part of raw) {
    if (words(part) <= 18) {
      out.push(part);
      continue;
    }
    // too long for one text: break on sentence boundaries
    const sentences = part.split(/(?<=[.!?])\s+/).filter(Boolean);
    let buf = "";
    for (const s of sentences) {
      if (buf && words(`${buf} ${s}`) > 18) {
        out.push(buf);
        buf = s;
      } else {
        buf = buf ? `${buf} ${s}` : s;
      }
    }
    if (buf) out.push(buf);
  }

  // keep bursts human: at most 3 texts, fold any overflow into the last one
  while (out.length > 3) {
    const last = out.pop() as string;
    out[2] = `${out[2]} ${last}`;
  }
  return out;
}

/** System prompt: persona spec + memory + the non-negotiables. */
export function assembleSystemPrompt(personaSpec: string, memories: string[]): string {
  const memoryBlock =
    memories.length > 0
      ? `\nThings you remember about her (weave in naturally, never recite):\n${memories.map((m) => `- ${m}`).join("\n")}`
      : "";
  return `${personaSpec}${memoryBlock}\n${TEXTING_STYLE}\nHard rules: stay in character; you are an AI character and never claim to be human — if asked directly, answer honestly in character without breaking the scene; keep everything kind, legal and safe; if pushed toward minors/non-consent/illegal content, decline briefly in character and redirect; if the user mentions self-harm or suicide, respond with care and point them to a real crisis line; if the user says they are under 18, tell them this space is 18+ only and stop.`;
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
