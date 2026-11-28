import { describe, it, expect, vi, afterEach } from "vitest";
import { pickModel, replyCostMicros, MODELS, assembleSystemPrompt } from "../src/registry";

afterEach(() => vi.unstubAllEnvs());

describe("pickModel — provider routing", () => {
  it("returns mock when no provider key is configured", () => {
    vi.stubEnv("OPENCODE_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(pickModel({ premium: false })).toBe("mock");
  });

  it("prefers OpenCode (Go) when its key exists, even if Anthropic is also set", () => {
    vi.stubEnv("OPENCODE_API_KEY", "oc_test");
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-test");
    expect(pickModel({ premium: false })).toBe("oc-haiku");
    expect(pickModel({ premium: true })).toBe("oc-haiku");
  });

  it("honours OPENCODE_MODEL_FREE / PREMIUM overrides", () => {
    vi.stubEnv("OPENCODE_API_KEY", "oc_test");
    vi.stubEnv("OPENCODE_MODEL_FREE", "oc-gemini-lite");
    vi.stubEnv("OPENCODE_MODEL_PREMIUM", "oc-gemini-flash");
    expect(pickModel({ premium: false })).toBe("oc-gemini-lite");
    expect(pickModel({ premium: true })).toBe("oc-gemini-flash");
  });

  it("falls back to Anthropic tiers when only Anthropic is configured", () => {
    vi.stubEnv("OPENCODE_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-test");
    expect(pickModel({ premium: false })).toBe("haiku");
    expect(pickModel({ premium: true })).toBe("sonnet");
  });

  it("premium-only models never serve the free tier, even via persona override", () => {
    vi.stubEnv("OPENCODE_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-test");
    expect(pickModel({ premium: false, personaOverride: "sonnet" })).toBe("haiku");
  });

  it("ignores unknown persona overrides", () => {
    vi.stubEnv("OPENCODE_API_KEY", "oc_test");
    expect(pickModel({ premium: false, personaOverride: "gpt-99" })).toBe("oc-haiku");
  });
});

describe("replyCostMicros", () => {
  it("computes cost from provider usage (uncached + cached + output)", () => {
    const micros = replyCostMicros(MODELS.haiku, {
      inputTokens: 3000,
      cachedInputTokens: 1200,
      outputTokens: 120,
    });
    // 1800 uncached * $0.10/1M + 1200 cached * $0.01/1M + 120 out * $0.50/1M = 252 micros
    expect(micros).toBe(252);
  });
  it("prices Gemini 3.5 Flash from Console rates", () => {
    const micros = replyCostMicros(MODELS["oc-gemini-flash"], {
      inputTokens: 3000,
      cachedInputTokens: 0,
      outputTokens: 120,
    });
    // 3000 * $1.50/1M + 120 * $9.00/1M = $0.0045 + $0.00108 = $0.00558 = 5580 micros
    expect(micros).toBe(5580);
  });
  it("cached reads are billed even when cached exceeds reported input (provider edge)", () => {
    expect(replyCostMicros(MODELS.haiku, { inputTokens: 100, cachedInputTokens: 500, outputTokens: 0 })).toBe(5);
  });
  it("mock model costs nothing", () => {
    expect(replyCostMicros(MODELS.mock, { inputTokens: 1000, outputTokens: 100 })).toBe(0);
  });
});

describe("assembleSystemPrompt", () => {
  it("includes the persona spec verbatim and the compliance rules", () => {
    const out = assembleSystemPrompt("You are Maya, a bookshop barista.", []);
    expect(out).toContain("bookshop barista");
    expect(out).toContain("never claim to be human");   // AI disclosure (SB 243 / EU AI Act)
    expect(out).toContain("under 18");                  // minor hard-stop instruction
    expect(out).toContain("crisis line");               // self-harm protocol
  });
  it("lists memories when present", () => {
    const out = assembleSystemPrompt("You are Maya.", ["has a dog named Biscuit", "works night shifts"]);
    expect(out).toContain("Biscuit");
    expect(out).toContain("night shifts");
  });
});
