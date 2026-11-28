# Compliance — AI romance/chat product (18+)

Not legal advice. This is the engineering checklist for the laws that apply to this exact product
class; engage counsel before launch and before taking real money.

Last updated: 2026-11-28.

## The three conflicts we just fixed in code

| Conflict | Law it breaks | Fix |
|---|---|---|
| Persona prompt said "never mention being an AI" and could deny being AI | California **SB 243** (companion chatbots, effective 1 Jan 2026) requires clear AI disclosure; EU AI Act Art. 50 transparency | Persistent **AI label** in UI (cards, profile, chat header) + prompt rule: never claim to be human; if asked directly, say honestly you're an AI, in character |
| No self-harm **crisis protocol** — only blocked content | SB 243 crisis protocol requirement; duty-of-care expectations | Crisis detection (keywords + classifier) → supportive canned response with real resources (988 US, Samaritans UK/IE, Tele-MANAS India, findahelpline.com), logged |
| Under-18 users could flirt (only sexual content was blocked) | Store rules (17+/18+), India **DPDP Act** (children <18), SB 243 (no sexual content to minors) | Age gate + **minor-disclosure hard stop**: any statement of being <18 → blocked with 18+ notice |

## Regimes that apply (by market)

### AI-specific
- **California SB 243** (companion chatbots, 2026): AI disclosure, crisis protocol, no sexual content to minors, annual reporting to CA AG. Applies to products "designed to simulate sustained human interaction / companionship" — our positioning does not exempt us if users use it romantically. Treat as in scope.
- **EU AI Act Art. 50**: transparency — users must know they're interacting with AI. No emotion-recognition/medical claims.
- **India MeitY AI advisories** (2026): label AI-generated/synthetic content; keep provenance.
- **Utah / Colorado AI Acts**: disclosure at interaction; Colorado adds consumer-rights duties (risk assessments) from 2026 — monitor.
- **Italy AGCM / other EU consumer regulators**: "romantic AI" marketing must not imply a real human relationship.

### Minors & age assurance
- We are **18+**. Self-declared birthdate is the floor; app stores require a 17+/18+ rating and (for romance-capable chat) age-range signals. Before launch: Apple **Declared Age Range** API, Google Play age signals, and a hard block on any under-18 disclosure.
- **COPPA (US)**: we must not knowingly collect data from <13; age gate + deletion on report.
- **DPDP Act (India)**: children = under 18; processing children's data requires verifiable parental consent — hence hard 18+ gate.

### Data protection
- **GDPR / UK GDPR**: lawful basis = contract (service) + legitimate interest (safety); no special-category data intended; DPA with every processor (Supabase, Stripe, OpenCode/Anthropic, Vercel, email); retention policy; DSAR export + erasure (implemented); breach notification 72h.
- **DPDP Act 2023 (India)**: notice + consent, data-principal rights, grievance officer, breach reporting to the Data Protection Board.
- **CCPA/CPRA (California)**: privacy notice, deletion/export, "do not sell" (we don't sell).

### Payments & consumer
- **FTC click-to-cancel / EU consumer rules**: easy cancellation, clear auto-renew disclosure, no dark patterns. Implemented: portal cancel + disclosure on `/upgrade`.
- **RBI e-mandate (India)**: recurring card mandates need AFA and pre-debit notification; handle at the provider level (Razorpay/Paddle) — verify before launch.
- **App stores**: digital goods via IAP on iOS/Android; no external payment links in-app.

### Platform / intermediary (India IT Rules 2021)
- Publish terms + privacy + **grievance officer** with contact, acknowledge complaints in 24h, resolve in 15 days.
- **36-hour takedown** on court/government order; monthly compliance report.
- **CSAM**: must not be generated or hosted; report to NCMEC / local authorities (POCSO in India). Our moderation blocks minor sexual content at input and generation.

### Content & IP
- No explicit sexual content (store rules + Indian obscenity law, BNS).
- Personas are original: no real names/likenesses, no celebrity voices, no competitor assets. AI-generated faces must be synthetic, not likenesses of real people.
- AI-generated images: keep generation logs (prompt + timestamp) per item — we do (`generated_media`).

## Status

| Requirement | Status |
|---|---|
| 18+ age gate | ✅ built (birthdate + DB check + cookie) |
| AI disclosure label | ✅ built (UI labels + prompt honesty rule) |
| Crisis protocol | ✅ built (detector + resources + logging) |
| Minor disclosure hard stop | ✅ built |
| Report / block (user-facing) | ✅ built (`/api/reports`, `/api/blocks`; in-chat menu; catalog + send-time enforcement) |
| Privacy policy / Terms | ✅ built (`/legal/privacy`, `/legal/terms`) |
| Data export (DSAR) | ✅ built (`/api/me/export`) |
| Account deletion (cascade) | ✅ built (`DELETE /api/me`, storage cleanup job pending) |
| Auto-renew disclosure | ✅ built on `/upgrade` |
| Grievance officer + contact page | ⬜ needs the operator's name/email before launch |
| Age assurance (store APIs) | ⬜ before mobile launch |
| Annual SB 243 report | ⬜ before CA launch |
| DPA signatures (Supabase, Stripe, OpenCode, Vercel) | ⬜ before launch |
| Trademark search (product + persona names) | ⬜ before brand |
| Retention schedule + purge job | ⬜ Phase 5 follow-up |
| India entity / GST / payment provider | ⬜ before revenue |

## Open questions for the operator (needed before launch)

1. Legal entity + jurisdiction (India entity? US LLC? decides DPDP vs GDPR lead authority).
2. Grievance officer name + contact (India IT Rules).
3. Whether any market will get an explicit-content tier (web-only) — changes the entire content regime.
4. Which store ratings to target (17+ vs 18+) — changes marketing and onboarding.
