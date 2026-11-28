# Recon map: AI persona chat ("real people, real chemistry") (Mobile + Web)

Scope: Original personas that text like real people — catalog browse, 1-on-1 chat, memory, voice notes, persona photos. Romance is possible when the user leads, but personas are never default-flirty, never sycophantic. Subscription, global D2C. 18+ only (mandatory: romance-capable chat + store rules).
For: The user's own business — not a "companion app"; the position is "text real people", not parasocial fantasy.
Date: 2026-11-28 (repositioned from companion framing)

Clean-room note: this recon studies what competitor apps **do** (features, flows, screen patterns) from public sources only. It does not take their code, characters, art, copy or user base.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | Character.AI pricing + memory features | character.ai/subscribe, blog.character.ai (memory, c.ai lite) | c.ai+ $9.99/mo, $94.99/yr; lite $4.99/mo; free = unlimited chat with ads; memory tiers are the upsell |
| 2 | Replika pricing + memory | apps.apple.com (Replika), help.replika.com | ~$7.99–19.99/mo, $69.99–79.99/yr, lifetime $299.99; memory editor is core to the product |
| 3 | Category price survey | darlings.ai/ai-companion-cost, heartie.net, blog.soullink.io | Nomi $15.99/mo, Kindroid $13.99/mo, Janitor+ $12.99/mo, Talkie $9.99/mo, PolyBuzz $9.90/mo; memory behind paywall is the standard upsell everywhere |
| 4 | Chai paywall history | chai-ai.com, store listings via companionhunt.com | Premium $13.99/mo, $134.99/yr; web Pro $9.99/wk or $159.99/yr; left the App Store 22 Oct 2026 |
| 5 | LLM API pricing (Nov 2026) | developers.openai.com/api/docs/pricing; ai.google.dev/gemini-api/docs/pricing; platform.claude.com pricing docs | Verified via provider pages + trackers 19–26 Nov 2026 |
| 6 | TTS pricing | elevenlabs.io/pricing/api; aistudio.google.com/docs/pricing; developers.openai.com | Gemini TTS ~$0.009–0.0135/min through 31 Dec 2026; ElevenLabs Flash $0.04/min |
| 7 | Image API pricing | bfl.ai/pricing; ai.google.dev (image models); leaxor.com, llmcostlab.com indexes | FLUX.2 klein $0.001–0.002/img → Nano Banana 2.1 $0.0336/img (1K) |
| 8 | Market signals | blog.character.ai (12 Oct 2026 update), press coverage | Character.AI filed Chapter 11 on 12 Oct 2026 (court-run sale); Chai left the App Store 22 Oct 2026 |

No screenshots captured (no browser tool connected this session); `replica/screens/` left empty. Store listings and walkthrough videos should be captured before `/replica-design`.

## Core loop

Pick a person from a catalog of 100, text them 1-on-1 — they remember you, have their own opinions and moods, send voice notes and photos — and hit a free limit that a subscription removes. Romance can develop if the user leads; the persona never performs a fantasy by default.

## Persona bible rules (non-negotiable)

- Each persona is a **real person**: specific job, age, city, opinions, verbal habits, a life outside the chat.
- **No sycophancy.** She can disagree, be busy, change the subject, or decline. She is not a service.
- **Romance, not servitude.** Flirting exists and chemistry can build; she never fawns, never calls the user "master/honey" unprompted, never offers explicit content.
- **No "companion" language** in names, taglines, bios or UI. She is a person you're texting, not a product feature.
- Boundaries are part of the character (and are enforced by moderation, not just the prompt).
- **Texting style is engine-level, not optional**: lowercase, 12 words max per text, up to 3 texts per burst, human pauses, no assistant voice, no policy language. (TEXTING_STYLE in packages/ai)

## Screens

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Age gate + ToS | first launch | 18+ confirmation, terms, privacy | modal, checkbox, links | first-run, rejected |
| S02 | Sign up / sign in | after age gate | create account | email+OTP or Google/Apple buttons | empty, loading, error, reset |
| S03 | Onboarding picker | after signup | pick first 1–3 personas (guided) | card carousel, vibe tags, skip | first-run, skipped |
| S04 | Discover / catalog | bottom tab 1 | browse 100 personas: featured, categories, vibes, search | grid, search bar, filter chips, cards | empty (no results), loading, offline |
| S05 | Persona profile | tap a card | bio, vibe tags, intro message sample, gallery preview, Start chat CTA | hero header, tag chips, CTA button, gallery strip | loading, error |
| S06 | Chat (core) | Start chat | 1-on-1 conversation with the persona | message list, streaming bubbles, typing, composer, photo attach, locked teasers, paywall bar | empty, loading, streaming, error, rate-limited (locked teasers shown), photo sending, offline, filtered |
| S07 | Voice message | in chat composer | record/send voice; play persona TTS voice notes | record button, waveform player, duration | recording, playing, denied mic permission, too long |
| S08 | Photo request / selfie | in chat or persona profile | persona "sends" a selfie; user gallery | request button, image card, regenerate, locked overlay (free tier) | generating, delivered, failed, paywalled, quota reached |
| S09 | Memory editor | persona header → memory | view what she remembers; edit, pin, delete | memory list, pin toggle, edit sheet, delete | empty, filled, confirm-delete |
| S10 | My companions | bottom tab 2 | all ongoing chats, unread badges, last message | list rows, unread dot, swipe actions | empty, unread, archived |
| S11 | Paywall | locked teaser / inline bar / Settings | tiers, prices, benefits | two plan cards (yearly featured), benefits, auto-renew disclosure, CTA | free, limit-hit, subscribed, cancelled, error |
| S12 | Profile & settings | bottom tab 4 | account, subscription mgmt, notification prefs, content prefs, delete account | rows, toggles, links, danger zone | signed-in, signed-out, subscribed, deleted |
| S13 | Web app | / on browser | responsive S04–S12 | same components, wide layout | same as above |

## Flows

```
F01 First chat (activation)
    S01 -> S02 -> S03 -> S06
    happy path taps: ~6
    edge: under 18 (blocked), signup fails, skips picker (-> S04)

F02 Discover a new persona
    S04 -> S05 -> S06
    happy path taps: ~4
    edge: no search results, persona retired, offline

F03 Core chat loop
    S06 (send -> typing -> streaming reply)
    edge: free daily limit hit -> 2 locked teasers + inline unlock bar (canned, no AI cost), content filter
    triggers a refusal (state shown inline), network drop mid-stream

F04 Voice message
    S06 -> S07 -> S06 (persona voice reply)
    edge: mic permission denied, recording too long, TTS fails (fallback text)

F05 Persona selfie
    S06 -> S08 -> S06
    edge: free-tier paywall, generation failed, quota reached, moderation reject

F06 Memory management
    S06 -> S09 (edit/pin/delete) -> S06
    edge: memory empty, delete confirm

F07 Subscribe
    S06 (limit hit) -> S11 -> (Stripe / App Store IAP) -> unlocked
    edge: purchase fails, restore purchases, cancel/refund state

F08 Re-engagement
    push ("she messaged you") -> deep link -> S06
    edge: notifications denied, persona "waiting" opener pre-generated

F09 Switch persona
    S10 -> S06 (other conversation)
    edge: unread badge clearing, archived chat

F11 Send a photo
    S06 (attach -> upload -> image bubble -> persona responds)
    edge: over 5MB, wrong type, upload denied, no network

F10 Account management
    S12 -> manage subscription / delete account
    edge: active subscription (cancel via store), data export request
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Persona card | grid, list, compact | default, loading (shimmer), retired | S03, S04, S05, S10 |
| Vibe tag chip | category, mood, language | default, selected, disabled | S03–S05 |
| Message bubble | user, persona, system/notice | sending, sent, streaming, failed-retry, filtered | S06 |
| Voice player | inline bubble, full-screen | idle, playing, paused, buffering | S06, S07 |
| Image card | selfie, gallery thumb | generating (skeleton), loaded, failed, locked, nsfw-blocked | S05, S06, S08 |
| Memory item | fact row | pinned, editing, confirming delete | S09 |
| Composer | text, voice, photo-request | empty, recording, disabled (limit), error | S06, S07 |
| Paywall sheet | modal, interstitial | monthly/annual toggle, purchasing, error | S06, S08, S11 |
| Limit meter | daily messages | free tier remaining, exhausted (premium: hidden) | S06, S11 |
| Tab bar | mobile bottom nav, web side rail | active, badge (unread) | S04, S10, S12 |
| Push notification | reply, daily opener, promo | deep-linked, dismissed | F08 |

## Inferred data model

```
User         id, email, auth_provider, birthdate, locale, content_prefs,
             sub_tier (free|premium), created_at
             evidence: S02, S12, store account requirements
             confidence: high
Persona      id, name, tagline, bio, vibe_tags[], avatar_url,
             system_prompt (tone/attitude spec), voice_id, intro_message,
             gallery_seed_ids, is_active
             evidence: S04, S05; the "100 different tones" requirement
             confidence: high
Conversation id, user_id, persona_id, created_at, last_message_at, unread
             evidence: S10
             confidence: high
Message      id, conversation_id, role (user|assistant|system),
             type (text|voice|photo), text, audio_url, image_url,
             model_used, tokens_in, tokens_out, created_at
             evidence: S06, S07, S08; cost tracking requirement
             confidence: high
Memory       id, user_id, persona_id, content, pinned, source_message_id,
             created_at, updated_at
             evidence: S09; c.ai memory blog; Replika memory screen
             confidence: high
Subscription user_id, tier, store (stripe|appstore|play), status,
             renews_at, entitlement_id
             evidence: S11, S12
             confidence: high
UsageCounter user_id, period, msgs_sent, voice_secs, images_gen
             evidence: free-tier limits (S06 limit meter), Chai's message caps
             confidence: high
GeneratedMedia id, user_id, persona_id, kind, url, prompt, moderation_status
             evidence: S08
             confidence: medium
ModerationEvent id, user_id, message_id, category, action (filter|flag|ban)
             evidence: category apps' safety centers; app store requirements
             confidence: medium
```

Relationships: User 1-n Conversation, Persona 1-n Conversation, Conversation 1-n Message, User 1-n Memory (per persona), User 1-1 Subscription, User 1-n UsageCounter/GeneratedMedia/ModerationEvent.

## Feature matrix

See `features.csv`. Must: 26, should: 9, could: 13, skip: 0. Funnel mechanics: `replica/membership-funnel.md`.

## Out of scope (cannot or should not be cloned)

- **Companion-app framing and mechanics** — "your AI girlfriend", relationship points, subservience, fantasy-first design. We are explicitly not that product.
- **Romance without an age gate** — 18+ is mandatory for a romance-capable chat product (store rules + law). Not negotiable.
- **Competitors' actual characters, art, lore and copy** — their IP. Our 100 personas need an original persona bible (names, backstories, voices, visual style). This is content production, not cloning, and it is a real workstream.
- **The community network** — Character.AI's user-created character ecosystem, follower counts, leaderboards. That is their network, not a feature.
- **Licensed celebrity voices and likenesses** — rights, not technology.
- **The users themselves** — no migration of another app's user base.
- Explicit-content territory that app stores reject (Apple 17+/18+ rules) — the paywall category norms (Candy.ai etc.) run web-only for a reason; app-store presence requires staying inside store content rules.

## Size

Screens 13, flows 10, entities 9. Hard parts:
1. **Persona consistency at scale** — 100 distinct, stable personalities (prompt/spec engineering + eval harness, not one prompt tweaked 100 times).
2. **Memory that feels like her** — extraction, retrieval, and the editor (the single biggest quality lever in this category).
3. **Safety + moderation + age gating** — this category is under legal and regulatory pressure (Character.AI's Chapter 11 follows lawsuits); App Store review for companion apps is strict.
4. **Unit economics vs heavy users** — power users send 100–300 msgs/day; model routing and quotas decide whether $9.99 is profitable (see cost model below).
5. **Realtime voice** (phase 2) — latency and cost are the killers; keep it out of MVP.

Size: **L** (a quarter for MVP with 2–3 engineers; the 100-persona content production can run parallel). Voice calls would push it to XL — explicitly deferred.

## AI cost model (the user's core question)

Per-turn shape (measured against category norms): persona system prompt ~800–1,200 tokens (cacheable, same every turn), history + retrieved memory ~1,800 tokens, output ~120 tokens (companion replies are short).

### Chat model options (list prices, Nov 2026, per 1M tokens)

| model | input | cached input | output | notes |
| --- | --- | --- | --- | --- |
| **Claude Haiku 5.5** | $0.10 | $0.01 | $0.50 | cheapest credible quality; 1M ctx; cache reads at 10% |
| **Gemini 3.1 Flash-Lite** | $0.25 | $0.025 | $1.50 | Google's cheapest current-gen for new projects |
| **GPT-5.6 Luna** | $0.20 | $0.02 | $1.20 | OpenAI's budget tier (GPT-5-mini retires 11 Dec 2026) |
| Gemini 3.8 Flash | $0.75 | $0.075 | $3.75 | doubles to $1.50/$7.50 on 1 Jan 2027 — do not build the business on it |

### Cost per user per month (chat only, 30 days, caching assumed)

| user | msgs/day | Haiku 5.5 | Gemini 3.1 Flash-Lite | GPT-5.6 Luna | Gemini 3.8 Flash |
| --- | --- | --- | --- | --- | --- |
| Light (free) | 20 | **$0.15** | $0.40 | $0.32 | $1.13 |
| Medium | 50 | **$0.38** | $0.99 | $0.79 | $2.84 |
| Heavy (paid) | 120 | **$0.91** | $2.38 | $1.90 | $6.80 |

### Voice (persona TTS voice notes)

| provider | ~per minute | 75 min/mo (10 voice msgs/day) |
| --- | --- | --- |
| Gemini 3.8 Flash-Lite TTS | $0.009 (→ $0.018 from 1 Jan 2027) | **$0.68 → $1.35** |
| Azure Neural TTS | $0.015 (0.5M chars/mo free) | ~$1.10 |
| ElevenLabs Flash/Turbo | $0.04 | **$3.00** (best voice quality — make it the premium tier's voice) |

### Persona selfies (premium feature)

| model | per image | 300/mo (10/day, 1.5x retries) |
| --- | --- | --- |
| FLUX.2 klein / FLUX.1 schnell | $0.001–0.004 | **$0.45–1.80** |
| FLUX 3 Klein 1K | $0.009 | **$4.05** |
| Nano Banana 2.1 (batch) | $0.0168 | **$7.56** (best character-consistency) |
| Nano Banana 2.1 (standard) | $0.0336 | $15.12 — dangerously close to the sub price |

### Bottom line

- **Recommended stack:** Claude Haiku 5.5 as default chat model (route paying users' "deep mode" to Sonnet 5.5 / GPT-5.6-class sparingly), Gemini Flash-Lite TTS for voice notes, ElevenLabs Flash as the premium voice, FLUX.2-klein-class images with Nano Banana batch as fallback.
- **Verified live (2026-11-28):** Haiku 5.5 streams through the **OpenCode Go** endpoint; per-reply cost logged from provider usage (448 in / 113 out = **101 µUSD**). Gemini 3.5 Flash via Console is **~15× Haiku** ($1.50/$9.00) — a paid-tier upgrade at most, never the free tier.
- **AI COGS per average paying user: ~$1.50–3.00/mo** → **70–85% gross margin at $9.99**; free tier costs ~$0.15–0.55/user/mo (absorbed at any realistic conversion ≥3%).
- Photo and voice quotas are the margin levers: unlimited photos at standard Nano Banana pricing on a $9.99 plan can cost more than the subscription itself.
- Pricing benchmark: $9.99/mo, $94.99/yr (category anchor: c.ai+), with a $4.99 light tier — proven by c.ai's lite plan.
- **Provider risk:** prices move fast (Gemini TTS/Flash doubles Jan 2027; GPT-5-mini retires Dec 2026; Character.AI's collapse shows even leaders restructure). Put model choice behind one internal gateway interface so switching is a config change, and re-price quarterly.

## Market notes (from source review)

- Category pricing is tight: $4.99–19.90/mo, and **memory behind the paywall is the universal upsell** — that matches the user's plan.
- October 2026 shook the category: Character.AI in Chapter 11 (12 Oct), Chai off the App Store (22 Oct). Distribution (app-store survival) and safety compliance are competitive advantages now, not chores.
- Differentiation angle from `/replica-entrepreneur` (later): review mining says the top complaints in this category are memory loss, repetitive/flat personalities, and aggressive paywalls — all three map directly onto this hybrid design.
