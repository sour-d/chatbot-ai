# Test plan (Phase 6)

Runner: Playwright (chromium), `pnpm e2e`. Base URL: `http://localhost:3000` (override `E2E_BASE_URL`).
Credentialed flows use the seeded account (`E2E_EMAIL` / `E2E_PASSWORD`).

## Covered (9/9 green, 2026-11-28)

| # | Flow | Notes |
|---|---|---|
| 1 | Unauthenticated guard | /discover → /auth/sign-in |
| 2 | Password sign-in → Discover | catalog renders, AI disclosure visible |
| 3 | Catalog search | `?q=witty` filters to Aria |
| 4 | Chat streaming | **SSE intercepted** — verifies UI streaming, optimistic bubble and done event with **no model call/cost** |
| 5 | Memory editor | add → pin → delete (covers RLS-scoped API + confirm dialog) |
| 6 | Report dialog | reason select → toast confirmation (writes a report row; cleaned from dev DB) |
| 7 | Locked teasers at limit | mocked 402 → blurred bubbles, Unlock CTA, "waiting" bar (no model call) |
| 8 | Photo attach | upload mocked → image bubble + streamed reply |
| 9 | Paywall state | premium account shows plan + Manage subscription |

## Gaps (next rounds)

- Age gate first-run path (new user without profile) — needs a throwaway account
- Free-limit → 402 → paywall toast (needs an exhausted free account)
- Billing checkout (test-mode 4242) — run manually with `stripe listen`; automate with Stripe test clocks later
- Mobile (Expo) — needs Detox/Maestro on a device/emulator; not Playwright
- Moderation paths (minor hard stop, crisis protocol) — API-level tests in `packages/ai` cover the pure logic; add one E2E for the 422 toast
- Visual regression — playwright screenshots per screen, compare in CI (`design-qa` skill)
