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

Harder than expected: streaming + persistence interleaving (assistant row persisted post-stream, optimistic placeholder replaced client-side); daily-limit enforcement as one atomic RPC.
