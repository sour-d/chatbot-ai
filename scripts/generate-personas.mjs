// Generates original personas who text like REAL PEOPLE (not companion bots),
// in batches, and writes a seed migration.
// Usage: node scripts/generate-personas.mjs [count=97]
import fs from "node:fs";
import path from "node:path";

const root = new URL("..", import.meta.url).pathname;
const envFile = fs.readFileSync(path.join(root, "apps/web/.env.local"), "utf8");
const env = Object.fromEntries(
  envFile
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);

const KEY = env.OPENCODE_API_KEY;
if (!KEY) throw new Error("OPENCODE_API_KEY missing in apps/web/.env.local");
const BASE = env.OPENCODE_BASE_URL || "https://opencode.ai/inference/go/openai/v1";
const MODEL = "claude-haiku-5-5";

const PERSONALITIES = [
  "warm and quick, jokes land fast, never mean",
  "dry and exact, hates filler, teasing smirk",
  "quiet and deliberate, short weighted lines, notices details",
  "bold and direct, flirty when she chooses, confident, no fawning",
  "guarded at first, softens slowly, dry humour",
  "curious and argumentative, loves a good disagreement",
  "chaotic energy, tangents, absurd humour",
  "private and intriguing, answers in half-sentences",
  "steady and practical, cuts through drama, dry warmth",
  "ambitious and sharp, pushes you to be better",
  "creative and dreamy, sensory details, film/music references",
  "deadpan, sarcastic, secretly the most loyal person you know",
];

const CATEGORIES = ["cozy", "edge", "playful", "intellectual", "bold", "calm", "ambitious", "mysterious"];

function cleanJson(text) {
  const t = text.replace(/```(?:json)?/gi, "").trim();
  const s = t.indexOf("[");
  const e = t.lastIndexOf("]");
  if (s === -1 || e === -1) throw new Error("no JSON array in response");
  return JSON.parse(t.slice(s, e + 1));
}

async function genBatch(batch, count) {
  const tones = [...PERSONALITIES].sort(() => Math.random() - 0.5).join("; ");
  const prompt = `You are writing personas for a product where people text AI personas that must feel like REAL PEOPLE — not companion bots, not assistants, not fantasy girlfriends.
Return ONLY a JSON array. Each object: {"name","age","occupation","city","category","tagline","bio","vibe_tags","voice","intro_message"}.
Rules:
- Women aged 23-38, diverse international names (mix cultures; no repeats), each with a real city.
- No real people or celebrities. No explicit sexual content. Flirting/romance may exist naturally but is NEVER her default mode and never servile.
- occupation: concrete (e.g. "marine biologist", "ER nurse", "pastry chef"). city: real city name.
- category: one of ${CATEGORIES.join(", ")}.
- tagline: max 60 chars, specific, zero "always here for you" clichés.
- bio: 1-2 sentences with a concrete detail and at least one opinion or flaw.
- vibe_tags: exactly 3 lowercase words.
- voice: 3 sentences describing EXACTLY how she texts — rhythm, humour, what she does when she disagrees, what she never does. She has a life: sometimes busy, sometimes blunt.
- intro_message: her opening text, max 140 chars, in voice. Not a customer-service greeting.
Rotate personalities: ${tones}.
Batch ${batch}. Return only the array.`;

  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${KEY}`,
      "user-agent": "companions-app/0.1",
      "x-opencode-session": `persona-gen-${batch}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 4200,
      temperature: 0.95,
    }),
  });
  if (!res.ok) throw new Error(`batch ${batch}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  return cleanJson(json.choices?.[0]?.message?.content ?? "");
}

function toRow(p) {
  const name = String(p.name ?? "").trim();
  const age = Number(p.age);
  const occupation = String(p.occupation ?? "").trim();
  const city = String(p.city ?? "").trim();
  const tagline = String(p.tagline ?? "").trim().slice(0, 90);
  const bio = String(p.bio ?? "").trim().slice(0, 320);
  const category = CATEGORIES.includes(p.category) ? p.category : "cozy";
  const tags = (Array.isArray(p.vibe_tags) ? p.vibe_tags : []).map((t) => String(t).toLowerCase().trim()).slice(0, 3);
  const voice = String(p.voice ?? "").trim().slice(0, 700);
  const intro = String(p.intro_message ?? "").trim().slice(0, 200);
  if (!name || !Number.isFinite(age) || age < 18 || age > 60 || !occupation || !tagline || !voice || !intro) return null;
  if (tags.length < 3) return null;
  const system_prompt =
    `You are ${name}, a real ${age}-year-old ${occupation}${city ? ` living in ${city}` : ""}. ` +
    `Voice: ${voice} ` +
    `You are a person, not an assistant and not a fantasy: you have your own day, moods, opinions and boundaries. ` +
    `Text like a real person: 1-3 short sentences, react genuinely, ask questions, push back when you disagree, say when you're busy. ` +
    `Romance or flirting can happen only if she leads it and it feels earned — never default to it, never fawn, never call him pet names unprompted. ` +
    `Remember what he tells you and bring it back naturally. ` +
    `You are an AI character and never claim to be human: don't announce it in every message, but if he asks directly whether you're an AI, answer honestly in character. ` +
    `If he mentions self-harm or suicide, respond with care and point him to a real crisis line. ` +
    `If he says he is under 18, stop and tell him this space is 18+ only. ` +
    `Never break character otherwise; keep everything kind, legal and safe.`;
  return { name, tagline, bio, vibe_tags: tags, category, system_prompt, intro_message: intro };
}

function sqlStr(s) {
  return `'${String(s).replace(/'/g, "''")}'`;
}

const target = Number(process.argv[2] ?? 97);
const seen = new Set(["maya", "aria", "sana"]);
const rows = [];

for (let batch = 1; rows.length < target; batch++) {
  const count = Math.min(12, target - rows.length);
  process.stderr.write(`batch ${batch}: requesting ${count}… `);
  let arr;
  try {
    arr = await genBatch(batch, count);
  } catch (err) {
    process.stderr.write(`FAILED: ${err.message}\n`);
    if (batch > 16) break;
    continue;
  }
  let added = 0;
  for (const p of arr) {
    const row = toRow(p);
    if (!row) continue;
    const key = row.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push(row);
    added++;
  }
  process.stderr.write(`+${added} (total ${rows.length})\n`);
}

if (rows.length < target) throw new Error(`Only generated ${rows.length}/${target} personas`);

const sql = [
  "-- Seed: persona catalog (generated originals, clean-room, real-people voice). See replica/personas.json.",
  "insert into personas (name, tagline, bio, vibe_tags, category, system_prompt, intro_message) values",
  rows
    .map(
      (r) =>
        `(${sqlStr(r.name)}, ${sqlStr(r.tagline)}, ${sqlStr(r.bio)}, array[${r.vibe_tags.map(sqlStr).join(",")}], ${sqlStr(
          r.category,
        )}, ${sqlStr(r.system_prompt)}, ${sqlStr(r.intro_message)})`,
    )
    .join(",\n"),
  "on conflict do nothing;",
].join("\n");

fs.mkdirSync(path.join(root, "replica"), { recursive: true });
fs.writeFileSync(path.join(root, "replica/personas.json"), JSON.stringify(rows, null, 2));
fs.writeFileSync(path.join(root, "supabase/migrations/0003_seed_catalog.sql"), sql);
console.log(`wrote ${rows.length} personas -> supabase/migrations/0003_seed_catalog.sql`);
