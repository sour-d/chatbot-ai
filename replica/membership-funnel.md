# Membership funnel — "the locked conversation"

Goal: a member hits the free limit at the exact moment they're most invested, and the product makes
that loss *visible* instead of just refusing them. Never fake what the AI said; show that something
real is waiting.

## The mechanic

```
free user ── sends message ──▶ limit reached
                                  │
                                  ├─ message is NOT sent (draft restored)
                                  ├─ 2 locked teasers appear in the chat
                                  │    • blurred text bubble + lock
                                  │    • blurred photo card + lock
                                  ├─ inline bar: "2 messages waiting · Unlock them"
                                  └─ every locked bubble has its own Unlock → /upgrade
```

- **Locked teasers are canned** (`apps/web/lib/teasers.ts`): persona-flavoured by category,
  **zero model calls, zero AI cost**, max 2 per conversation per day.
- They are stored with `locked = true` and rendered blurred (`blur-[5px]`, `select-none`) —
  the text exists in the DOM, so it's *not* a secret; it's an honest "there's more here".
- The member's attempted message is **restored to the composer** — never silently dropped.
- Photo teasers hint at the media feature; the real photo feature is live for members.

## Why this converts better than a toast

1. **Loss aversion, made concrete** — two messages they can almost read, not a generic paywall.
2. **It's in the conversation, not a modal** — no navigation cost, no interruption.
3. **Persona-voiced** — "Wait — before you go. There's something I wanted to tell you." lands
   harder than "Upgrade to continue" because it's *her* voice.
4. **Two CTAs, one decision** — inline bar + per-bubble Unlock both land on the same plan page.
5. **Premium state removes the tease** — no locked bubbles for subscribers; the bar disappears.

## Guardrails

- Never generate teaser text with the model in a loop — canned only (cost + honesty).
- Never claim the teaser is a specific thing they did; keep it vague and persona-voiced.
- Cap at 2/day per conversation so it never feels spammy.
- No dark patterns in the paywall: real prices, cancel-anytime, test-mode label until live.
- Legal: locked teasers still show the **AI** label; no explicit content; 18+ gate stays.

## Metrics to watch (when analytics exists)

| metric | target |
| --- | --- |
| free users who hit the limit | % of activated users (activation = 3+ messages) |
| limit-hit → visited /upgrade | 40%+ |
| /upgrade → checkout started | 8–15% |
| teaser → unlock within 24h | 5–10% |

## Variants to test later

- 1 vs 2 teasers; text vs photo-first.
- Teaser copy: question ("Do you want to know what I said?") vs statement.
- Bar microcopy: "2 messages waiting" vs "She sent 2 more".
- Monthly-first vs yearly-first layout (current: yearly featured).
