# Backend status

Phase 5 — `/replica-backend`. Last updated 2026-11-28.

## Done and verified live

- **Auth**: Supabase Auth (email OTP/magic link, Google OAuth wiring). Age gate writes `profiles.birthdate` + DB `adult` check. Sessions via http-only cookies (`@supabase/ssr`).
- **Database**: 13 tables, RLS on every user-owned table **with-check** policies (verified: user-scoped client only — no service key needed for the slice). Atomic daily limit RPC (`increment_usage`). Webhook idempotency table ready.
- **Moderation**: two-stage gate — keyword fast-path + Haiku classifier (JSON verdict), fail-open on provider error, every block logged to `moderation_events`. Verified: blocked message → HTTP 422, no quota charged, event row written.
- **Memory**: manual editor (S09) + **automatic extraction** after N replies (default 4; env `MEMORY_EXTRACT_EVERY`), dedupe against existing facts, cap 50/persona (pinned never pruned). Verified: facts auto-extracted from transcript and recalled in chat.
- **AI cost accounting**: every assistant message stores model, tokens in/out, `ai_cost_micros` from provider usage.
- **Error surfacing**: provider failures (billing, model access) return actionable SSE errors; empty completions are never persisted.
- **Stripe (test-mode, verified live)**: `/upgrade` paywall (S11), Checkout + Billing Portal, webhook (signature verify + event-id idempotency), **and pull-based reconciliation** (`/api/stripe/reconcile` + on the success redirect) so a missed webhook can never strand a paying user. Verified: test-mode checkout completed → `subscriptions` active (price, period end) → `entitlements` premium → UI + cap reflect it. Webhook delivery itself still needs `stripe listen` running with the matching `whsec_` (no events received yet — reconciliation covered it).

## Not yet (next in Phase 5)

- [ ] **Stripe webhook delivery** — run `stripe listen` with the matching `whsec_`; events currently reconciled by pull, not pushed. Add a daily reconcile job.
- [ ] **Native IAP**: App Store JWS / Play RTDN validation (needs mobile + store accounts).
- [ ] **Push**: Expo push tokens + daily openers (needs mobile scaffold).
- [ ] **Memory extraction as a job** (now fire-and-forget in the request; move to Inngest for serverless safety).
- [ ] **Report/block UI** (events API exists; screens missing).
- [ ] **GDPR**: deletion cascade exists in schema; export endpoint + storage cleanup job pending.
- [ ] Rate limiting beyond the daily message quota (auth, sign-up, email).

## Security checklist

- [x] secrets in `.env.local` only, `.env*` gitignored (verified `git check-ignore`)
- [x] server-side auth on every route (401s verified)
- [x] authorisation scoped by RLS on reads and writes
- [x] moderation + age gate on the chat path
- [x] cost/usage accounting server-side
- [ ] rate limits on auth/email endpoints
- [ ] webhook signature verification (arrives with Stripe)
- [ ] `npm audit` clean (run before deploy)
- [ ] privacy policy listing processors (Stripe, Resend, host)

## Env variables (`.env.example`)

`NEXT_PUBLIC_SUPABASE_URL/ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (webhooks only), `OPENCODE_API_KEY`, `OPENCODE_MODEL_FREE/PREMIUM`, `OPENCODE_BASE_URL`, `MEMORY_EXTRACT_EVERY`, `ANTHROPIC_API_KEY` (optional fallback). Stripe/Resend keys land with their step.

## Known risks

- Go subscription is dev-only (coding-agent ToS) — production: Console credits or Anthropic direct.
- Fire-and-forget extraction can be dropped on serverless — move to Inngest.
- Prompt-cache coverage not yet measured per persona (gateway supports it; verify before scaling).
