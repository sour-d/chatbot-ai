# Pipeline state — AI-companion chat app

Legend: [ ] todo · [~] in progress · [x] done (date)
This file is the resume point for every session. See the `product-pipeline` skill for each phase's skills, gates and artifacts.

- [x] Phase 1 — Recon (replica-recon) → `replica/recon.md`, `replica/features.csv`, AI cost model. DONE 2026-11-28
- [x] Phase 0 — Discover & define — SKIPPED 2026-11-28 (scope locked in recon + stack gate; revisit if scope drifts)
- [x] Phase 2 — Architecture (replica-architect) → `replica/architecture.md`, `replica/schema.sql`. Stack: Next.js + Expo TS monorepo, Supabase, Stripe + native IAP, Inngest, AI gateway. DONE 2026-11-28
- [x] Phase 3 — Design system → `replica/design/tokens.json` (contrast: 19 pairs, 0 AA failures), `tokens.css` (+ Tailwind v4 mapping), `components.md` (15 specs). DONE 2026-11-28. Gates note: design-review / a11y / anti-slop / impeccable run on built screens at the first build gates; primitives on the `/design` route are the first task of Phase 4.
- [~] Phase 4 — Build frontend — IN PROGRESS 2026-11-28: web core DONE; mobile scaffold DONE (Expo + NativeWind + streaming chat via bearer auth) — S01 age gate, S02 sign-in, S04 discover, S05 persona, S06 streaming chat, S09 memory editor, S10 companions, /design primitives; live Haiku 5.5 via OpenCode Go with memory recall verified; 12 gateway tests. Remaining: mobile scaffold (Expo + NativeWind), then Phase 5.
- [ ] Phase 5 — Backend - [ ] Phase 5 — Backend & AI — IN PROGRESS 2026-11-28: moderation gate + auto memory extraction DONE and verified live. Next in phase: Stripe (test mode) + entitlements, report/block UI, Inngest job for extraction, then personas/eval. Checklist: replica/backend.md AI — IN PROGRESS 2026-11-28: moderation + auto memory extraction DONE (verified live); Stripe paywall/checkout/portal/webhook code-complete (S11, awaiting user test keys); next: live Stripe verification, report/block UI, Inngest job, personas 3→100 + eval harness. Checklist: replica/backend.md
- [~] Phase 6 — Test — STARTED 2026-11-28: Playwright 7/7 green (auth, catalog, streaming with mocked SSE, memory CRUD, report, paywall). Plan: replica/test-plan.md. Gaps listed there.
- [ ] Phase 7 — Parity (replica-diff). Gate: all must-features done
- [ ] Phase 8 — Market signal (replica-entrepreneur)
- [~] Phase 9 — Brand — WORKING BRAND 2026-11-28: **Kithra**, clay/terracotta accent, voice guide, logo brief. Sweep clean; contrast 19/0. Name checks (trademark/domain/handles) TO RUN — see replica/brand.md
- [ ] Phase 10 — Launch assets (replica-launch)
- [ ] Phase 11 — Deploy (replica-deploy). Gate: preflight all green
- [ ] Phase 12 — Operate & iterate (ongoing)

Next action: continue Phase 5 — Stripe test mode + entitlements, report/block UI, inngest extraction job. Then persona catalog (3→100) + eval harness.
