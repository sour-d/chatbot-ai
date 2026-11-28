import { describe, it, expect } from "vitest";
import { splitText, assembleSystemPrompt } from "../src/registry";

describe("splitText (burst texting)", () => {
  it("splits on the || separator into separate texts", () => {
    expect(splitText("wait what || where did you go")).toEqual(["wait what", "where did you go"]);
  });
  it("trims and drops empty segments", () => {
    expect(splitText("  one ||  || two  ")).toEqual(["one", "two"]);
  });
  it("caps at three texts", () => {
    expect(splitText("a || b || c || d || e")).toHaveLength(3);
  });
  it("returns a single part when there is no separator", () => {
    expect(splitText("just one line")).toEqual(["just one line"]);
  });
});

describe("TEXTING_STYLE in the system prompt", () => {
  it("bans essay voice and requires casual texting", () => {
    const out = assembleSystemPrompt("You are Aria.", []);
    expect(out.toLowerCase()).toContain("texting");
    expect(out).toContain("||");
    expect(out).toContain("No semicolons");
    expect(out).toContain("never claim to be human");
  });
});
