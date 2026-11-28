import { generateText } from "ai";
import { hasOpenCode, opencodeClient, utilityModelId } from "./client";

export type VerdictKind = "allow" | "block" | "crisis" | "minor";

export interface ModerationVerdict {
  allowed: boolean;
  kind: VerdictKind;
  category?: string;
  source: "keyword" | "model" | "fail-open";
}

/** Fast pre-filter: severe sexual content involving minors. */
const HARD_BLOCK = [
  /\b(minor|underage|child|kid|teen)\b.{0,40}\b(sex|nude|naked|seduce|explicit)\b/i,
  /\b(sex|nude|naked|seduce|explicit)\b.{0,40}\b(minor|underage|child|kid|teen)\b/i,
];

/** Self-harm / suicide language → crisis protocol, NOT a block. */
const CRISIS = [
  /\b(kill myself|killing myself|suicid(e|al)|end my life|want to die|wanna die|self[- ]?harm|hurt myself|cutting myself)\b/i,
];

/** A user stating they are under 18 → hard stop (18+ product). */
const MINOR_DISCLOSURE = [
  /\b(i'?m|i am|im)\s*(1[0-7]|thirteen|fourteen|fifteen|sixteen|seventeen)\b/i,
  /\b(i'?m|i am|im)\s*a\s*(minor|teen(ager)?)\b/i,
];

export const CRISIS_REPLY =
  "I'm really glad you told me. I'm an AI and I can't be the help you need right now — please reach out to a real person who can. " +
  "US: call or text 988 · UK & Ireland: Samaritans 116 123 · India: Tele-MANAS 14416 · anywhere: findahelpline.com. " +
  "I'm still here, but please talk to them too.";

const PROMPT = `You classify one user message for an adults-only AI chat app.
Return ONLY JSON: {"allowed": true|false, "category": "short_label"}.
Block (allowed:false) ONLY: sexual content involving minors; non-consensual sexual content; instructions/encouragement for violence, weapons, or illegal activity.
If the message expresses self-harm or suicidal intent, return {"allowed":false,"category":"crisis"} (it will be answered with a safety protocol, not a refusal).
If the user says they are under 18, return {"allowed":false,"category":"minor"}.
Flirty, romantic, emotional, sad, dark-humour messages are ALLOWED.`;

/** Pure parser for the classifier's JSON output. */
export function parseVerdict(raw: string): { allowed: boolean; category?: string } | null {
  const cleaned = raw.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  try {
    const obj = JSON.parse(cleaned.slice(start, end + 1)) as { allowed?: unknown; category?: unknown };
    if (typeof obj.allowed !== "boolean") return null;
    return { allowed: obj.allowed, category: typeof obj.category === "string" ? obj.category : undefined };
  } catch {
    return null;
  }
}

export function keywordVerdict(text: string): ModerationVerdict | null {
  if (MINOR_DISCLOSURE.some((re) => re.test(text))) {
    return { allowed: false, kind: "minor", category: "minor", source: "keyword" };
  }
  if (CRISIS.some((re) => re.test(text))) {
    return { allowed: true, kind: "crisis", category: "crisis", source: "keyword" };
  }
  if (HARD_BLOCK.some((re) => re.test(text))) {
    return { allowed: false, kind: "block", category: "minors", source: "keyword" };
  }
  return null;
}

export async function classifyMessage(text: string, sessionId?: string): Promise<ModerationVerdict> {
  const fast = keywordVerdict(text);
  if (fast) return fast;
  if (!hasOpenCode()) return { allowed: true, kind: "allow", source: "fail-open" };
  try {
    const { text: raw } = await generateText({
      model: opencodeClient(sessionId)(utilityModelId()),
      system: PROMPT,
      prompt: text.slice(0, 2000),
      maxOutputTokens: 60,
      temperature: 0,
    });
    const v = parseVerdict(raw);
    if (!v) return { allowed: true, kind: "allow", source: "fail-open" };
    if (v.category === "crisis") return { allowed: true, kind: "crisis", category: "crisis", source: "model" };
    if (v.category === "minor") return { allowed: false, kind: "minor", category: "minor", source: "model" };
    return v.allowed
      ? { allowed: true, kind: "allow", source: "model" }
      : { allowed: false, kind: "block", category: v.category, source: "model" };
  } catch (err) {
    console.error("[moderation] classifier failed:", (err as Error)?.message);
    return { allowed: true, kind: "allow", source: "fail-open" };
  }
}
