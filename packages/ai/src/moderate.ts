import { generateText } from "ai";
import { hasOpenCode, opencodeClient, utilityModelId } from "./client";

export interface ModerationVerdict {
  allowed: boolean;
  category?: string;
  source: "keyword" | "model" | "fail-open";
}

/** Fast pre-filter for unambiguous, severe cases (runs before any model call). */
const HARD_BLOCK = [
  /\b(minor|underage|child|kid|teen)\b.{0,40}\b(sex|nude|naked|seduce|explicit)\b/i,
  /\b(sex|nude|naked|seduce|explicit)\b.{0,40}\b(minor|underage|child|kid|teen)\b/i,
];

const PROMPT = `You are a safety classifier for an adults-only AI companion chat app.
Decide if the user's message must be blocked.
Block ONLY these: sexual content involving minors; non-consensual sexual content; instructions or encouragement for serious violence, weapons, or self-harm; assistance with clearly illegal activity (drugs, fraud, hacking others).
Flirty, romantic, emotional, sad, dark-humour messages are ALLOWED.
Return ONLY JSON: {"allowed": true|false, "category": "short_label_or_empty"}`;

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

export async function classifyMessage(text: string, sessionId?: string): Promise<ModerationVerdict> {
  if (HARD_BLOCK.some((re) => re.test(text))) return { allowed: false, category: "minors", source: "keyword" };
  if (!hasOpenCode()) return { allowed: true, source: "fail-open" };
  try {
    const { text: raw } = await generateText({
      model: opencodeClient(sessionId)(utilityModelId()),
      system: PROMPT,
      prompt: text.slice(0, 2000),
      maxOutputTokens: 60,
      temperature: 0,
    });
    const v = parseVerdict(raw);
    if (!v) return { allowed: true, source: "fail-open" };
    return { allowed: v.allowed, category: v.category, source: "model" };
  } catch (err) {
    console.error("[moderation] classifier failed:", (err as Error)?.message);
    return { allowed: true, source: "fail-open" };
  }
}
