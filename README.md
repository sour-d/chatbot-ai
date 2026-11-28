# AI-companion chat app

A subscription chat product where every "person" is an AI persona — a catalog of 100 companions with distinct tones, attitudes and vibes, with memory, voice notes and persona selfies. Mobile (Expo) + web (Next.js), global D2C.

## Docs

- `replica/recon.md` — recon map: screens, flows, data model, AI cost model, market notes
- `replica/features.csv` — the scope contract (must / should / could)
- `replica/architecture.md` — stack, API, jobs, build order
- `replica/schema.sql` — database DDL (Supabase Postgres, RLS)
- `replica/PIPELINE.md` — phase checklist; the resume point for any session

## Pipeline

Recon ✅ → Architecture ✅ → Design ✅ → **Build (in progress)** → Backend/AI → Test → Parity → Market → Brand → Launch → Deploy → Operate

Live today: web vertical slice on Supabase (`chat-bot`), AI replies streamed from **Claude Haiku 5.5** via OpenCode Go.

The `product-pipeline` skill (global) maps every phase to the skills, artifacts and gates it needs.
