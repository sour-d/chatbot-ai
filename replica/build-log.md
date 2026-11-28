# Build log

| date | screen/feature | status | notes |
| --- | --- | --- | --- |
| 2026-11-28 | Shell: monorepo scaffold (turbo, web app, tokens wired, Tailwind v4) | done | mobile app scaffolded next; vertical slice proves web first |
| 2026-11-28 | `/design` primitives page | done | Button, Input, Avatar, Chip, Skeleton, limit meter demo |
| 2026-11-28 | S01 age gate | done | httpOnly cookie + profiles.birthdate (DB `adult` check) |
| 2026-11-28 | S02 sign in (email OTP + Google) | done | Supabase Auth, callback code exchange |
| 2026-11-28 | S04 discover (search + grid + empty/loading) | done (web) | server-side filter; category chips land with more personas |
| 2026-11-28 | S05 persona profile + start chat | done (web) | intro message preview |
| 2026-11-28 | S06 chat + streaming | done (web) | SSE stream, optimistic send, 402→paywall toast, cost logged per reply |
| 2026-11-28 | Settings stub | partial | sign-out works; plan mgmt + deletion in Phase 5 |
| 2026-11-28 | AI gateway (`@repo/ai`) | done | model registry, tier routing, cost micros from provider usage, mock fallback without key |
| 2026-11-28 | Live AI provider E2E | done | OpenCode Go → **Claude Haiku 5.5**, streamed in-character reply, session header wired, cost logged (448 in / 113 out = 101 µUSD). Go is dev-only (coding-agent ToS) — prod = Console credits or Anthropic direct |
| 2026-11-28 | S10 companions list | done | previews, relative time, empty state, shared AppNav |
| 2026-11-28 | S09 memory editor | done | add/edit/pin/delete via `/api/memories`; verified live recall — Maya referenced "sister Anya + puppy" from a manually added memory |
| 2026-11-28 | Phase 5: moderation gate | done | keyword fast-path + Haiku classifier; 422 on block, no quota charged, `moderation_events` written (verified live) |
| 2026-11-28 | Phase 5: auto memory extraction | done | after N replies (dev 1, prod 4): dedupe, cap 50, pinned safe; verified — auto-extracted "night shift at a hospital" + "learning piano" and recalled them |

Harder than expected: streaming + persistence interleaving (assistant row persisted post-stream, optimistic placeholder replaced client-side); daily-limit enforcement as one atomic RPC.
| 2026-11-28 | Phase 5: Stripe billing verified | done | test checkout → active subscription (price_1Ughg0…, renews 2026-12-28) → premium entitlement → UI + cap. Webhook never delivered (`stripe listen` off) — added pull-reconcile on success + `/api/stripe/reconcile`; fixed `getMe` entitlements lookup (`user_id`, not `id`) |
| 2026-11-28 | Phase 5: compliance pass | done | AI disclosure labels + honest-if-asked prompts (SB 243 / EU AI Act); crisis protocol with real resources; under-18 hard stop; /legal pages; DSAR export + account deletion; auto-renew disclosure; prompts migrated |
| 2026-11-28 | Phase 5: report/block | done | in-chat menu (report dialog with 5 reasons, block); blocked personas vanish from Discover (verified) and chat returns 403; reports + blocks tables with RLS; severe reasons also logged to moderation queue |
| 2026-11-28 | Mobile parity | done | memory screen (add/pin/delete) + report/block actions via Alert menu; memory/report/block APIs now accept bearer tokens; mobile tsc clean |
| 2026-11-28 | Phase 6: Playwright E2E | done | 7/7 green in 19.5s, no model calls (chat SSE mocked): auth guard, sign-in, search, streaming UI, memory CRUD, report, paywall |
| 2026-11-28 | Phase 9: brand | done (working) | Kithra + terracotta palette applied web/mobile; tokens + legal + metadata updated; contrast 19/0; sweep clean; E2E 7/7 green. Trademark/domain checks pending |
| 2026-11-28 | UI overhaul v2 | done | warm canvas + white cards, gradient avatars, richer persona cards, hero + category chips, chat with avatars/timestamps/typing, split sign-in, pricing cards. Fixed root cause: dev server clobbered `.next` (isolated `NEXT_DIST_DIR` for e2e builds) |
| 2026-11-28 | Locked-teaser funnel | done | free limit → 2 canned locked messages (blurred + Unlock), photo teaser, inline bar, draft restored; 2/conversation/day; zero AI cost; mobile shows locked too |
| 2026-11-28 | Photo messages | done | attach → private bucket → signed URL → image bubble; 5MB limit; E2E covers upload path |
| 2026-11-28 | Human texting pass | done | reply generation → burst texts (max 3, ≤12 words, lowercase) delivered with 0.7–1.6s pauses + typed chunks; assistant voice banned; refusal style in voice. Live: "welcome home. shoes off yet?" + "long day again? tell me the worst bit" |
| 2026-11-28 | Human texting pass | done | prompt style block (lowercase, ≤12 words/text, no summaries/either-or questions, human refusals) + burst delivery via `||` with typing pauses + hard 18-word guard; verified live: "damn. still in the door? come sit, i'll pour you something warm" (12 words) |
