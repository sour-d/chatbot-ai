# Architecture: AI-companion chat app (a rebuild of the Character.AI catalog × Replika memory pattern)

Date: 2026-11-28 · Stack gate: confirmed by user (default TS stack, native IAP + Stripe)

## Stack

| layer | choice | why |
| --- | --- | --- |
| web | Next.js (App Router) + TypeScript + Tailwind | managed hosting, SSR for the landing/marketing pages, one language with mobile |
| mobile | Expo (React Native) | iOS + Android from one TS codebase; push notifications solved; shares API client and types with web |
| monorepo | pnpm workspaces + Turborepo | `apps/web`, `apps/mobile`, `packages/api-client`, `packages/types`, `packages/ai` |
| database | Postgres on Supabase | auth + storage + realtime + RLS bundled; free tier covers development |
| ORM | Drizzle | typed SQL, light, no query magic to debug |
| auth | Supabase Auth (email OTP, Google, Apple) | age gate sits in front; native Apple sign-in required by stores |
| payments | Stripe (web) + native IAP (App Store, Play) — no RevenueCat | backend validates App Store JWS + Play RTDN receipts; entitlements unified in one table |
| email | Resend | transactional only (receipts, deletion confirmation) |
| jobs | Inngest | cron + event-driven, idempotent by design, free tier |
| files | Supabase Storage | voice notes, persona media, generated selfies (signed URLs) |
| hosting | Vercel (web + API routes) | zero-ops; Fly only if websocket needs outgrow it |
| AI | provider-agnostic in-app gateway (`packages/ai`, Vercel AI SDK adapters) | models change quarterly — recon cost model; routing = config + `personas.model_override` |

ADRs: 001 TS monorepo (one language mobile+web) · 002 Supabase bundle · 003 Drizzle · 004 in-app AI gateway, model-per-tier · 005 native IAP + Stripe with backend receipt validation · 006 Inngest · 007 persona prompts as data + eval harness · 008 monolith, no microservices · 009 UI + motion libraries (below).

**ADR-004 note (live, 2026-11-28):** default provider is **Claude Haiku 5.5 via the OpenCode Go endpoint** (`https://opencode.ai/inference/go`, OpenAI-compatible; requires `x-opencode-session` per conversation + client user-agent). Go is dev-only per its coding-agent terms — production runs the same model via Console pay-as-you-go (`/inference/openai/v1`, credits) or direct Anthropic. All three share one `ModelSpec` registry entry, so switching is config.

**UI & motion libraries (ADR-009, via `pick-ui-library`):**

| concern | web | mobile (Expo) |
| --- | --- | --- |
| accessible primitives | base-ui | Zeego + native |
| variants/styling | cva + clsx (Tailwind v4) | NativeWind v4 (same tokens.css) |
| animation | motion (springs, layout, AnimatePresence) | Reanimated + Gesture Handler (Moti for declarative) |
| sheets/drawers | Vaul | @gorhom/bottom-sheet |
| toasts | Sonner | Zeego menu + Sonner-style toast |
| lists | Virtuoso (chat history) | FlashList (inverted chat list) |
| images | next/image | expo-image + blurhash (selfie placeholders) |
| icons | Lucide (MIT, clean-room rule) | Lucide (lucide-react-native) |
| feedback numbers | NumberFlow (limit meter, parity score) | Reanimated text |
| state | zustand (client stores) | zustand |
| haptics | — (web n/a) | expo-haptics on send/like moments |
| theming | next-themes (dark mode later) | Appearance + NativeWind |

## Schema

Tables: 13. Access rules: Supabase RLS on every user-owned table (`user_id = auth.uid()`); `personas` and `persona_media` world-readable (active rows only), service-role writes.

```sql
-- see replica/schema.sql (full DDL: tables, enums-as-checks, indexes, RLS policies)
```

Key constraints the recon demands:
- **One active conversation per (user, persona)** — partial unique index, `on conflict` upsert on create.
- **Atomic free-tier limit** — `increment_usage(user_id)` security-definer RPC returns remaining; never read-then-write.
- **Webhook idempotency** — `webhook_events(source, event_id)` unique; duplicates ignored.
- **Message dedupe** — `messages.client_uuid` unique (offline retries from mobile).
- **Cost accounting** — every assistant message stores `model`, `tokens_in/out`, `ai_cost_micros` (bigint) from the provider's usage response (not estimates — Claude 4.7+ tokenizer counts ~30% more tokens).

## API

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| GET /api/personas?category&q&cursor | browse/search catalog | anyone (active) | filters | persona cards | F02 |
| GET /api/personas/[id] | persona detail + intro | anyone | — | persona + gallery preview | F02 |
| GET /api/personas/[id]/gallery | curated media | anyone | — | media list | F02 |
| POST /api/conversations | get-or-create 1:1 chat | signed-in | personaId | conversation | F02 |
| GET /api/conversations | my companions list | signed-in | — | conversations + unread | F09 |
| GET /api/conversations/[id]/messages?cursor | history | owner | cursor | page of messages | F03 |
| POST /api/conversations/[id]/messages | send + **streamed** reply (SSE) | owner | {clientUuid, text \| voiceUrl \| photoRequest} | stream; enforces limit, moderation, logs cost | F03–F05 |
| POST /api/upload/audio | voice note upload (≤60s) | signed-in | audio | storage url | F04 |
| POST /api/conversations/[id]/tts | synthesize persona voice for a reply | owner | messageId | audio url (cached) | F04 |
| POST /api/conversations/[id]/selfie | generate persona selfie | premium, quota'd | — | media (async job) | F05 |
| GET/POST /api/memories?personaId | list/create memory | owner | content | memories | F06 |
| PATCH/DELETE /api/memories/[id] | edit/pin/delete | owner | — | — | F06 |
| GET /api/me | profile + entitlement + usage left | signed-in | — | boot payload | all |
| PATCH /api/me · POST /api/me/export · DELETE /api/me | prefs · GDPR export · cascade delete | signed-in | — | — | F10 |
| POST /api/push/register | Expo push token | signed-in | token, platform | — | F08 |
| POST /api/stripe/checkout · /portal | web subscription | signed-in | priceId | url | F07 |
| POST /api/webhooks/stripe · /appstore · /play | entitlement sync (idempotent) | public+signature | event | — | F07 |
| POST /api/reports | report/block persona or content | signed-in | target, reason | — | safety |

Jobs (Inngest): `daily-opener` (per-user 09:00 local tz — generate persona opener + push, F08) · `memory-extract` (event-driven after every 10th message) · `usage-rollup` (daily UTC) · `media-cleanup` (weekly orphans) · `subscription-reconcile` (daily, catches missed webhooks) · `persona-media-seed` (on persona create).

## The parts that bite

- **time zones/DST:** daily openers scheduled per `profiles.timezone`; free-tier day is UTC (stated in UI) to keep counters simple.
- **idempotency:** store webhooks arrive twice — `webhook_events` dedupe; message sends deduped by `client_uuid`.
- **races:** free limit via atomic RPC; conversation creation via partial unique index + upsert.
- **rate limits:** per-user quotas on TTS and selfie endpoints from `usage_counters`; provider rate limits handled with one retry + model fallback in the gateway.
- **realtime/offline:** SSE streaming web + Expo; optimistic sends queued offline; Supabase Realtime multi-device sync deferred (could).
- **search:** pg_trgm + tsvector on personas (name, tagline, bio, vibe_tags).
- **file limits:** voice ≤ 60s / 5 MB; selfies 1024px; all media via signed URLs.
- **app store rules:** digital-goods unlocking on mobile must use IAP — no outbound payment links in the iOS app; entitlements checked at message-send time, not UI time.
- **GDPR:** `on delete cascade` from profiles + storage cleanup job + export endpoint.
- **COGS guard:** photo/TTS quotas read the recon cost model; heavy-user AI cost must stay ≤ ~30% of subscription.

## Build order

1. **Vertical slice (proves the stack):** S02 Supabase auth → S04 catalog (3 seeded personas) → S06 send message → streamed reply via gateway on Claude Haiku 5.5. Tables: profiles, personas, conversations, messages. Routes: personas, conversations, messages.
2. **Must-haves by area** (from `features.csv`): memory + S09 + extraction job · full 100-persona catalog + search · free limit + Stripe + webhooks + entitlements + S11 · voice notes (S07, Gemini TTS) · selfies (S08, FLUX-class, quotas) · push + daily openers (F08) · moderation + reports · account deletion · web parity (S13).
3. **Should-haves:** STT voice input, regenerate/edit, style controls, premium "deep mode" (better model), galleries.
4. **Could-haves:** custom personas, realtime calls, progression, gifts, localization, ads.
5. **Fixes from replica-entrepreneur** once Phase 8 runs.
