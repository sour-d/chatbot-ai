# Running the vertical slice (web)

1. **Supabase**: project `chat-bot` (`oaqleczomivuwmjyhevs`). Migrations are applied;
   re-apply from `supabase/migrations/` (0001 schema, 0002 personas) if you reset it.
2. **Env**: values live in `apps/web/.env.local` (gitignored):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `OPENCODE_API_KEY` — **OpenCode Go** key (opencode.ai/console). Default model is
     **Claude Haiku 5.5** (`oc-haiku`) via the Go endpoint, `https://opencode.ai/inference/go`.
     Optional: `OPENCODE_MODEL_FREE` / `OPENCODE_MODEL_PREMIUM` (e.g. `oc-gemini-lite`).
   - Optional fallback: `ANTHROPIC_API_KEY` (Haiku 5.5 / Sonnet 5.5 tiers).
   - No key = clearly-labelled mock stream; everything else still works.
3. **Cost model**: Haiku 5.5 is $0.10/$0.50 per 1M tokens (~$0.91/mo for a 120-msg/day user).
   Gemini 3.5 Flash is $1.50/$9.00 — only worth it as a paid-tier upgrade, never for free tier.
4. **Go caveat (important)**: Go is built for *coding-agent* traffic — it requires the
   `x-opencode-session` header (wired: conversation id) and a client user agent, and traffic
   is monitored for abuse. Fine for dev/testing; **don't ship a consumer product on a Go key**.
   For production use Console pay-as-you-go credits (`OPENCODE_BASE_URL=https://opencode.ai/inference/openai/v1`,
   top up at opencode.ai/console) or direct Anthropic — both serve Haiku 5.5 at the same price.
5. **Auth**: email OTP / magic link works out of the box. The link returns to
   `http://localhost:3000` (project Site URL). Google OAuth is optional.
6. **Run**:
   ```bash
   pnpm install
   pnpm --filter @repo/web dev
   ```
7. Open http://localhost:3000 → age gate → sign in → Discover → pick Maya/Aria/Sana → chat.
   `/design` shows the primitives. Free tier: 25 messages/day, enforced atomically in Postgres.

## Stripe test mode — 5 minutes to enable

1. **Prices** (dashboard → Products, test mode): create "Companions Premium" with two recurring prices —
   $9.99/month and $94.99/year. Copy both `price_...` ids.
2. **Secret key**: dashboard → Developers → API keys → test secret (`sk_test_...`) → `STRIPE_SECRET_KEY`.
3. **Webhook secret**: install the Stripe CLI, then
   `stripe listen --forward-to localhost:3000/api/webhooks/stripe` → copy the `whsec_...` it prints →
   `STRIPE_WEBHOOK_SECRET`. (Events the code handles: checkout.session.completed,
   customer.subscription.created/updated/deleted, invoice.payment_failed — all signature-verified,
   event-id deduped, retry-safe.)
4. **Service role key**: the webhook writes with the service role (no user session).
   Dashboard → Project Settings → API Keys → secret key → `SUPABASE_SERVICE_ROLE_KEY`.
5. Restart the server, open `/upgrade`, pay with test card **4242 4242 4242 4242** (any future expiry/CVC).
   Premium flips via webhook within seconds; the 25/day cap disappears.

## Test account (already seeded)

`test@local.dev` / `foobarbazz` — on /auth/sign-in click **"Use a password instead"**. A confirmed user with a profile and one Maya
conversation, created for API/e2e testing. Password sign-in is not in the UI (OTP is the
product flow); use the API or Supabase dashboard to exercise it.

## Mobile (Expo)

```bash
pnpm install
cp .env.example apps/mobile/.env   # fill EXPO_PUBLIC_* (API_URL = LAN IP on a real device)
pnpm --filter @repo/mobile start   # scan the QR with Expo Go
```

Screens: sign-in (email/password) → Discover (live catalog + search) → chat with streaming replies.
Tokens are shared with web via `apps/mobile/tailwind.config.js` (mirrors `replica/design/tokens.json`);
keep it in sync when the palette changes. Native auth uses `Authorization: Bearer` — the API
(`/api/conversations`, `/api/chat/...`) accepts both cookie and bearer sessions.
Next mobile steps: memory screen, report/block sheet, push notifications, App Store/Play IAP.

## Tests (Playwright)

A running dev server owns `.next`, so e2e/prod builds use an isolated dist dir:

```bash
# 1. isolated production build + server
cd apps/web
NEXT_DIST_DIR=.next-e2e pnpm next build
NEXT_DIST_DIR=.next-e2e pnpm next start -p 3002

# 2. run the suite against it (no model calls — SSE/upload are mocked)
cd ../..
E2E_BASE_URL=http://localhost:3002 pnpm e2e
```

Screenshots for design review land in `/tmp/opencode/shots` (`e2e/screens.spec.ts`).
