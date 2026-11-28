import { describe, it, expect } from "vitest";
import { pickModel, replyCostMicros, MODELS, assembleSystemPrompt } from "../src/registry";

describe("pickModel", () => {
  it("free tier gets haiku even with a persona override to sonnet", () => {
    expect(pickModel({ premium: false, personaOverride: "sonnet" })).toBe("haiku");
  });
  it("premium gets sonnet", () => {
    expect(pickModel({ premium: true })).toBe("sonnet");
  });
  it("unknown override falls back to tier default", () => {
    expect(pickModel({ premium: false, personaOverride: "gpt-99" })).toBe("haiku");
  });
});

describe("replyCostMicros", () => {
  it("computes cost from provider usage (uncached + cached + output)", () => {
    const micros = replyCostMicros(MODELS.haiku, {
      inputTokens: 3000,
      cachedInputTokens: 1200,
      outputTokens: 120,
    });
    // 1800 uncached * $0.10/1M + 1200 cached * $0.01/1M + 120 out * $0.50/1M
    // = $0.00018 + $0.000012 + $0.00006 = $0.000252 = 252 micros
    expect(micros).toBe(252);
  });
  it("mock model costs nothing", () => {
    expect(replyCostMicros(MODELS.mock, { inputTokens: 1000, outputTokens: 100 })).toBe(0);
  });
  it("cached reads are billed even when cached exceeds reported input (provider edge)", () => {
    // 500 cached × $0.01/1M = $0.000005 = 5 micros
    expect(replyCostMicros(MODELS.haiku, { inputTokens: 100, cachedInputTokens: 500, outputTokens: 0 })).toBe(5);
  });
});

describe("assembleSystemPrompt", () => {
  it("includes the persona spec verbatim", () => {
    const out = assembleSystemPrompt("You are Maya, a bookshop barista.", []);
    expect(out).toContain("bookshop barista");
    expect(out).toContain("18+ safe");
  });
  it("lists memories when present", () => {
    const out = assembleSystemPrompt("You are Maya.", ["has a dog named Biscuit", "works night shifts"]);
    expect(out).toContain("Biscuit");
    expect(out).toContain("night shifts");
  });
});
