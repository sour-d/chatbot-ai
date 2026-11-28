# Brand: Kithra

Working brand, 2026-11-28. Screening checks below are **to run**, not results.
A trademark lawyer must clear the name before money goes into it.

## Angle

"Text real people." Personas feel like people with jobs, opinions and boundaries —
romance possible, never default, never servile. We are explicitly not a companion app.

## Name

**Kithra** — invented, from *kith* (friends, kin, the people you know). Short, sayable
after hearing once, no awkward meaning in major languages, no resemblance to the category's
names (Character.AI, Replika, Chai, Talkie, Nomi).

| check | status |
| --- | --- |
| US trademark (classes 9, 42) — tmsearch.uspto.gov | to run |
| EU trademark — euipo / TMview | to run |
| Canada — ISED | to run |
| WIPO Global Brand Database | to run |
| Domain: kithra.com / .app / .chat | to run (RDAP inconclusive in sandbox) |
| App Store + Play exact-name search | to run |
| Handles: X, Instagram, TikTok, GitHub | to run |
| Web search "Kithra" + category | to run |

## Palette

Roles stay the same (tokens.json); values changed. Clay/terracotta — warm, human,
deliberately far from the category's blue/purple.

| role | value |
| --- | --- |
| accent | `#b4432f` (terracotta) |
| accent-soft | `#f8e9e4` |
| on-accent | `#ffffff` |
| neutrals | warm greys already in tokens (`#f6f5f4`, `#eceae7`, `#1b1917`) |

`contrast.py`: **19 pairs, 0 AA failures** (accent on bg 5.55:1, on surface 5.10:1).

## Logo brief

- **Idea:** a small mark like two speech tails meeting — two people, not a heart, not a robot.
- **Type:** monogram "K" plus wordmark; wordmark alone must work at 16px.
- **Deliverables:** SVG, iOS app icon 1024×1024 (no transparency), favicon set, social 1200×630.
- **Must not:** resemble any competitor mark; no hearts/neon gradients; no "AI" robot iconography.
- **Test:** 16px favicon, dark surface, next to competitor logos for shared-shape check.

## Voice

Three words: **direct, warm, unimpressed** (not blunt, not sweet, not cynical).

| do | don't |
| --- | --- |
| "She's not a customer-service bot — she'll tell you when she's busy." | "Your perfect AI girlfriend is waiting!" |
| "Free messages reset at midnight UTC." | "Oopsie! You're all out of credits 🙈" |
| "Report it. We read these." | "We take your report very seriously." |
| "You blocked Aria. You won't see her again." | "Are you sure? This action is irreversible!" |
| "18+ only. We mean it." | "Please confirm you are of legal age." |

### Rewritten strings (shipped)

| where | now |
| --- | --- |
| sign-in subtitle | "One account, a hundred someone's. Adults only (18+), AI personas." |
| paywall headline | "Keep the conversation going" |
| paywall sub | "One plan, every conversation — no daily limits." |
| free-limit toast | "You're out of free messages for today" / "Upgrade to keep talking." |
| block confirm | "Block {name}? You won't see or chat with them again." |
| report toast | "Report sent" / "We'll review it. Thank you." |
| AI label | "AI" pill on cards, profile ("AI persona · 18+ · she isn't a real person"), chat header |
| memory empty | "Nothing yet. {name} will weave in whatever you add here." |
| empty catalog | "No one matches "{q}" yet. Try a different vibe." |
| empty chats | "No one here yet" / "Pick someone from Discover and say hello." |
