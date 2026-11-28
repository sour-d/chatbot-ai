# Running the vertical slice (web)

1. **Supabase**: create a project at supabase.com → SQL editor → paste and run
   `supabase/migrations/0001_init.sql`, then `0002_seed_personas.sql`.
2. **Env**: `cp .env.example apps/web/.env.local` and fill in the Supabase URL/keys
   (+ `ANTHROPIC_API_KEY` for real replies — without it the gateway streams a
   clearly-marked mock so the flow still works).
3. **Auth providers**: Google OAuth is optional; email OTP works out of the box.
4. **Run**:
   ```bash
   pnpm install
   pnpm --filter @repo/web dev
   ```
5. Open http://localhost:3000 → age gate → sign in → Discover → pick Maya/Aria/Sana → chat.
   `/design` shows the primitives. Free tier: 25 messages/day, enforced atomically in Postgres.
