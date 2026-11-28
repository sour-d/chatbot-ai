# Component specs

From the recon component inventory (S01–S13). Roles come from `tokens.json` — no raw hex. Sizes are touch-target-first (min 44px on mobile). Every interactive component: real element, visible focus (`2px ring accent`), keyboard reachable, label exposed to screen readers. Motion: `--duration-fast/base`, `--ease-out-soft`; gestures use `--ease-spring`. Primitives are built once on the `/design` route (first task of Phase 4) on Radix/shadcn accessible bases before any screen.

## Button
  variants  primary (bg accent, text on-accent), secondary (bg surface-2, text), ghost (transparent, text), danger (bg danger, text white)
  sizes     sm 32px, md 40px, lg 48px (full-width on mobile CTAs)
  states    default, hover (shade 4%), active (scale .98), focus-visible (2px ring accent), disabled (40% opacity), loading (spinner keeps label for SR)
  tokens    radius md, font sm/600
  a11y      real <button>; loading label stays; danger reserved for destructive only
  used on   S02, S03, S05, S08, S10, S11, S12

## PersonaCard
  variants  grid card (S04), list row (S10 "my companions"), hero card (S03 onboarding)
  anatomy   avatar (radius lg), name (base/600), tagline (sm, text-muted), vibe chips (max 3, +n overflow), CTA
  states    default, loading (shimmer skeleton), retired (grayscale + notice), unread badge (list row)
  tokens    surface bg, border, radius lg, shadow card
  a11y      whole card = one link "Chat with {name}"; avatar has empty alt (name is the label)
  used on   S03, S04, S05, S10

## VibeChip
  variants  filter (toggleable), display (read-only)
  states    default, selected (bg accent-soft, text, ring accent), disabled
  tokens    radius pill, font xs/500, padding 4/12
  a11y      toggle = real checkbox semantics (`aria-pressed`); group labelled "Vibes"
  used on   S03, S04, S05

## MessageBubble
  variants  user (bg accent-soft, align end), persona (bg surface, align start), system notice (centered, text-muted, xs)
  anatomy   text (base), timestamp (xs, text-muted, on hover/long-press), tail via single-corner radius
  states    sending (60%), sent, streaming (cursor pulse), failed (danger tint + retry), filtered (system notice "can't respond to that")
  tokens    radius lg (persona: bottom-left sm; user: bottom-right sm), shadow bubble, max-width 78%
  a11y      list semantics (`role=log`, `aria-live=polite` new messages); sender not announced every bubble
  used on   S06

## VoicePlayer
  variants  inline bubble (in MessageBubble), recording bar (in Composer)
  anatomy   play/pause button 44px, waveform (accent bars), duration (xs)
  states    idle, recording (pulse + 60s cap countdown), playing (bars animate), paused, buffering, denied (mic permission CTA)
  tokens    radius pill for bar
  a11y      real button, progress via `aria-valuenow`; transcript text exposed when STT exists
  used on   S06, S07

## ImageCard
  variants  selfie in chat (MessageBubble type=photo), gallery thumb (S05), generating skeleton
  states   generating (skeleton + label "taking a photo…"), loaded, failed (retry), locked (blur + paywall CTA), quota (limit meter), blocked (moderation notice)
  tokens    radius lg, shadow card, aspect 4:5 default
  a11y      alt = "{persona} selfie" + prompt context; never auto-announce
  used on   S05, S06, S08

## MemoryItem
  variants  fact row (default), pinned (pin icon filled)
  anatomy   content (sm), persona avatar (xs), edit/delete actions (long-press mobile, hover web)
  states    default, editing (inline input), confirm-delete (danger sheet), empty (illustration + "she'll remember what you tell her")
  tokens    surface bg, radius md
  a11y      swipe actions duplicated in overflow menu; delete needs confirm dialog
  used on   S09

## Composer
  variants  text (+attach row), voice-recording, locked (limit reached)
  anatomy   input (auto-grow 1–6 lines), attach photo-request, mic, send
  states    empty (send disabled), recording, limit-hit (meter + upgrade CTA replaces send), offline (banner "sent when back online" queue)
  tokens    surface bg, border-input on focus, radius pill
  a11y      send = submit; mic = toggle with `aria-pressed`; limit text announced politely
  used on   S06, S07

## PaywallSheet
  variants  interstitial (limit hit), settings (S12), photo-quota
  anatomy   headline, benefit rows, monthly/annual toggle (annual pre-selected, savings badge), plan cards, CTA, restore purchases, legal links
  states    closed, open (scrim overlay), purchasing (loading), error, subscribed (success)
  tokens    shadow pop, radius lg top (mobile sheet / centered modal web)
  a11y      focus trap, `role=dialog`, ESC + scrim close; price not only in colour
  used on   S06, S08, S11, S12

## LimitMeter
  variants  inline chip (composer top), banner (limit reached), hidden (premium)
  anatomy   "x of y free messages today" + progress bar
  states    ok, low (warning tint), exhausted (CTA → PaywallSheet)
  tokens    xs text, radius pill
  a11y      progressbar with valuetext; state changes announced politely
  used on   S06, S11

## TabBar
  variants  mobile bottom (Discover, Companions, Profile), web side rail (same + web-only entries)
  states    active (accent icon + label), inactive (text-muted), badge (unread count)
  tokens    surface bg, border top; 48px targets
  a11y      `role=tablist`-like nav with aria-current="page"
  used on   S04, S10, S12, S13

## PushNotification (OS-level spec)
  variants  reply ("{persona}: {preview}"), daily opener (persona voice), promo (rare, default off)
  states    deep link → S06; dismissal respected
  a11y      sound/vibration default OS; group by persona (thread id)
  used on   F08

## Avatar
  variants  persona (round, sm 32 / md 40 / lg 64 / hero 96), user (account), placeholder (initial on surface-2 while image loads)
  states    default, loading, retired (grayscale)
  a11y      decorative next to a name (alt="")
  used on   everywhere

## Input
  variants  text, birthdate (S01), search (S04), inline edit (S09)
  states    default, focus (border-input → 2px ring accent), filled, error (border danger + message below in danger sm), disabled
  tokens    surface bg, radius md, min-height 44px
  a11y      real <input>, `<label>` always, error via `aria-describedby` + `aria-invalid`
  used on   S01, S02, S04, S09, S12
