# Pipeline state — AI-companion chat app

Legend: [ ] todo · [~] in progress · [x] done (date)
This file is the resume point for every session. See the `product-pipeline` skill for each phase's skills, gates and artifacts.

- [x] Phase 1 — Recon (replica-recon) → `replica/recon.md`, `replica/features.csv`, AI cost model. DONE 2026-11-28
- [x] Phase 0 — Discover & define — SKIPPED 2026-11-28 (scope locked in recon + stack gate; revisit if scope drifts)
- [x] Phase 2 — Architecture (replica-architect) → `replica/architecture.md`, `replica/schema.sql`. Stack: Next.js + Expo TS monorepo, Supabase, Stripe + native IAP, Inngest, AI gateway. DONE 2026-11-28
- [x] Phase 3 — Design system → `replica/design/tokens.json` (contrast: 19 pairs, 0 AA failures), `tokens.css` (+ Tailwind v4 mapping), `components.md` (15 specs). DONE 2026-11-28. Gates note: design-review / a11y / anti-slop / impeccable run on built screens at the first build gates; primitives on the `/design` route are the first task of Phase 4.
- [ ] Phase 4 — Build frontend (screen-by-screen, tick features.csv). Gate: code-reviewer per screen. First task: scaffold monorepo + primitives on `/design` route
- [ ] Phase 5 — Backend & AI (auth, chat, TTS, images, Stripe, 100 persona prompts + eval harness). Gate: security-reviewer
- [ ] Phase 6 — Test. Gate: no open S1/S2
- [ ] Phase 7 — Parity (replica-diff). Gate: all must-features done
- [ ] Phase 8 — Market signal (replica-entrepreneur)
- [ ] Phase 9 — Brand (replica-brand). Gate: sweep clean
- [ ] Phase 10 — Launch assets (replica-launch)
- [ ] Phase 11 — Deploy (replica-deploy). Gate: preflight all green
- [ ] Phase 12 — Operate & iterate (ongoing)

Next action: run Phase 4 — say `/replica-build` (vertical slice: auth → catalog → first streamed chat).
