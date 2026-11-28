import { generateText } from "ai";
import { hasOpenCode, opencodeClient, utilityModelId } from "./client";

const PROMPT = `You extract durable memories from a companion chat.
Return ONLY a JSON array of short third-person facts about the user, maximum 3.
Facts must be durable: people, pets, work, school, tastes, plans, important events.
Never include moods, small talk, quotes, speculation, or anything already in the "known" list.
Write facts as compact statements, e.g. "Has a dog named Biscuit", "Works night shifts at a hospital".
If there is nothing durable, return [].`;

/** Pure parser — unit-tested against real model output shapes. */
export function parseFacts(raw: string, existing: string[] = []): string[] {
  const cleaned = raw.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start === -1 || end === -1) return [];
  let arr: unknown;
  try {
    arr = JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return [];
  }
  if (!Array.isArray(arr)) return [];
  const known = existing.map((e) => e.trim().toLowerCase());
  const out: string[] = [];
  for (const item of arr) {
    if (typeof item !== "string") continue;
    const fact = item.trim().replace(/\s+/g, " ");
    if (fact.length < 5 || fact.length > 200) continue;
    const low = fact.toLowerCase();
    if (known.some((k) => k === low || k.includes(low) || low.includes(k))) continue;
    out.push(fact);
    if (out.length === 3) break;
  }
  return out;
}

/** Extracts up to 3 new durable facts from a transcript. Returns [] on any failure. */
export async function extractMemoryCandidates(args: {
  transcript: string;
  existing: string[];
  sessionId?: string;
}): Promise<string[]> {
  if (!hasOpenCode()) return []; // no key -> skip silently; chat still works
  try {
    const { text } = await generateText({
      model: opencodeClient(args.sessionId)(utilityModelId()),
      system: PROMPT,
      prompt: `Known:\n${args.existing.map((e) => `- ${e}`).join("\n") || "(none)"}\n\nTranscript:\n${args.transcript}`,
      maxOutputTokens: 300,
      temperature: 0.1,
    });
    return parseFacts(text, args.existing);
  } catch (err) {
    console.error("[memory] extraction failed:", (err as Error)?.message);
    return [];
  }
}
