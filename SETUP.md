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

## Test account (already seeded)

`test@local.dev` / `test-password-123` — on /auth/sign-in click **"Use a password instead"**. A confirmed user with a profile and one Maya
conversation, created for API/e2e testing. Password sign-in is not in the UI (OTP is the
product flow); use the API or Supabase dashboard to exercise it.
