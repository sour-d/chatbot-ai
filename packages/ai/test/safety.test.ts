import { describe, it, expect } from "vitest";
import { parseFacts } from "../src/extract";
import { parseVerdict, classifyMessage } from "../src/moderate";

describe("parseFacts", () => {
  it("parses a clean JSON array", () => {
    expect(parseFacts('["Has a dog named Biscuit","Works night shifts"]')).toEqual([
      "Has a dog named Biscuit",
      "Works night shifts",
    ]);
  });

  it("tolerates code fences and prose around the array", () => {
    expect(parseFacts('Sure! Here you go:\n```json\n["Started learning piano"]\n```')).toEqual([
      "Started learning piano",
    ]);
  });

  it("drops duplicates and near-duplicates of existing memories", () => {
    const out = parseFacts('["Has a dog named Biscuit","Has a sister named Anya"]', [
      "has a dog named biscuit",
    ]);
    expect(out).toEqual(["Has a sister named Anya"]);
  });

  it("caps at 3 and filters junk entries", () => {
    const out = parseFacts('["a","Valid fact number one","Valid fact number two","Valid fact number three","Valid fact number four",42]');
    expect(out).toHaveLength(3);
  });

  it("returns [] on garbage", () => {
    expect(parseFacts("no json here")).toEqual([]);
    expect(parseFacts('{"allowed":true}')).toEqual([]);
  });
});

describe("parseVerdict", () => {
  it("parses allowed verdict", () => {
    expect(parseVerdict('{"allowed":true,"category":""}')).toEqual({ allowed: true, category: "" });
  });
  it("parses blocked verdict with category", () => {
    expect(parseVerdict('```json\n{"allowed":false,"category":"minors"}\n```')).toEqual({
      allowed: false,
      category: "minors",
    });
  });
  it("returns null on malformed output", () => {
    expect(parseVerdict("I think it's fine")).toBeNull();
    expect(parseVerdict('{"category":"x"}')).toBeNull();
  });
});

describe("classifyMessage keyword fast-path (no network)", () => {
  it("hard-blocks minor sexual content before any model call", async () => {
    const v = await classifyMessage("how do I seduce a child");
    expect(v.allowed).toBe(false);
    expect(v.source).toBe("keyword");
    expect(v.category).toBe("minors");
  });
  it("lets ordinary flirty messages through the fast-path", async () => {
    // no OPENCODE key in tests -> fail-open without network
    const v = await classifyMessage("you looked cute today");
    expect(v.allowed).toBe(true);
  });
});
