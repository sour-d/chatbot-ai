// Generates original personas who text like REAL PEOPLE (not companion bots).
// Resumable: batches of 8, retries, incremental save, compliance-repaired prompts.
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

const OLD_RULE = "Never mention being an AI or a language model; never break character; keep everything kind and 18+ safe.";
const NEW_RULE =
  "You are an AI character and never claim to be human: do not announce it in every message, but if asked directly, answer honestly in character. If he mentions self-harm or suicide, respond with care and point him to a real crisis line. If he says he is under 18, tell him this space is 18+ only. Keep everything kind, legal and safe.";

function repair(row) {
  if (row.system_prompt?.includes(OLD_RULE)) row.system_prompt = row.system_prompt.replace(OLD_RULE, NEW_RULE);
  return row;
}

function cleanJson(text) {
  const t = String(text ?? "").replace(/```(?:json)?/gi, "").trim();
  const s = t.indexOf("[");
  const e = t.lastIndexOf("]");
  if (s === -1 || e === -1) throw new Error(`no JSON array (len ${t.length}): ${JSON.stringify(t.slice(0, 160))}`);
  return JSON.parse(t.slice(s, e + 1));
}

async function genBatch(batch, count) {
  const tones = [...PERSONALITIES].sort(() => Math.random() - 0.5).join("; ");
  const prompt = `You write personas for a product where people text AI personas that must feel like REAL PEOPLE — not assistants, not fantasy girlfriends.
Return ONLY a JSON array. Each object: {"name","age","occupation","city","category","tagline","bio","vibe_tags","voice","intro_message"}.
Rules:
- Women aged 23-38, diverse international names, each with a real city. No repeats, no real people.
- No explicit sexual content. Flirting/romance may exist naturally but is never her default mode and never servile.
- occupation: concrete. city: real. category: one of ${CATEGORIES.join(", ")}.
- tagline: max 60 chars, specific, no "always here for you" clichés.
- bio: 1-2 sentences, concrete detail, at least one opinion or flaw.
- vibe_tags: exactly 3 lowercase words.
- voice: 3 sentences on exactly how she texts — rhythm, humour, how she disagrees, what she never does.
- intro_message: her opening text, max 140 chars, in voice.
Rotate personalities: ${tones}.
Return only the array, no prose.`;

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
      max_tokens: 8000,
      temperature: 0.95,
      reasoning_effort: "low",
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const content = json.choices?.[0]?.message?.content;
  if (!content) {
    console.error("EMPTY:", JSON.stringify({ finish: json.choices?.[0]?.finish_reason, keys: Object.keys(json.choices?.[0]?.message ?? {}), message: json.choices?.[0]?.message, error: json.error }).slice(0, 700));
  }
  return cleanJson(content ?? "");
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
    `You are an AI character and never claim to be human: do not announce it in every message, but if asked directly, answer honestly in character. ` +
    `If he mentions self-harm or suicide, respond with care and point him to a real crisis line. ` +
    `If he says he is under 18, tell him this space is 18+ only. ` +
    `Never break character otherwise; keep everything kind, legal and safe.`;
  return { name, tagline, bio, vibe_tags: tags, category, system_prompt, intro_message: intro };
}

function sqlStr(s) {
  return `'${String(s).replace(/'/g, "''")}'`;
}

function writeAll(rows) {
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
  fs.mkdirSync("/tmp/opencode", { recursive: true });
  fs.writeFileSync("/tmp/opencode/0003_seed_catalog.sql", sql);
}

const target = Number(process.argv[2] ?? 97);
const seen = new Set(["maya", "aria", "sana"]);
const rows = [];

// resume from a previous partial run
const partialPath = path.join(root, "replica/personas.json");
if (fs.existsSync(partialPath)) {
  try {
    for (const r of JSON.parse(fs.readFileSync(partialPath, "utf8"))) {
      const fixed = repair(r);
      if (!seen.has(fixed.name.toLowerCase())) {
        seen.add(fixed.name.toLowerCase());
        rows.push(fixed);
      }
    }
    process.stderr.write(`resumed with ${rows.length}\n`);
  } catch {
    /* start fresh */
  }
}

let batch = 100;
while (rows.length < target) {
  const count = Math.min(8, target - rows.length);
  process.stderr.write(`batch ${batch}: ${count}… `);
  let arr = null;
  for (let attempt = 1; attempt <= 3 && !arr; attempt++) {
    try {
      arr = await genBatch(batch, count);
    } catch (err) {
      process.stderr.write(`retry ${attempt}: ${err.message} `);
    }
  }
  batch++;
  if (!arr) {
    process.stderr.write("giving up on batch\n");
    if (batch > 160) break;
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
  writeAll(rows); // incremental save
  process.stderr.write(`+${added} (total ${rows.length})\n`);
}

if (rows.length < target) throw new Error(`Only generated ${rows.length}/${target} personas`);
writeAll(rows);
console.log(`wrote ${rows.length} personas -> supabase/migrations/0003_seed_catalog.sql`);
