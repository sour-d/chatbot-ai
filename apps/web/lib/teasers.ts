/**
 * Canned "locked" teasers shown when the free limit is hit.
 * Deliberately static: NO model calls, NO cost — and never stored as readable content.
 * They are persona-flavoured by category, deterministic-ish by persona + day.
 */
const POOLS: Record<string, string[]> = {
  cozy: [
    "Wait — before you go. There's something I've been wanting to tell you…",
    "I keep thinking about what you said earlier. Come back and I'll explain.",
    "Okay, one more thing. It's important. Promise you'll read it?",
  ],
  edge: [
    "Don't leave yet. I have a question I only ask people who keep up.",
    "You're going to want to see what I typed next. Trust me.",
    "Fine. One more message and then I'm done being nice about it.",
  ],
  playful: [
    "No no no, you can't leave on THAT. I have a much better line.",
    "Okay but hear me out — I saved the good story for now.",
    "This is the part where you come back and I pretend I wasn't waiting.",
  ],
  intellectual: [
    "Before you decide — there's a counterargument you haven't heard.",
    "I've been rereading our conversation. One thing doesn't add up.",
    "I'll make you a deal: one more thought, then you choose.",
  ],
  bold: [
    "Leaving already? I was just about to say something honest.",
    "I don't chase. But I will leave this here for you.",
    "You're going to regret not reading this one. Your call.",
  ],
  calm: [
    "Stay a moment longer. I wrote something I'd like you to have.",
    "The quiet part of the evening is when I say the real things.",
    "Whenever you're ready — I'll still be here with it.",
  ],
  ambitious: [
    "New message: the version of this I actually meant to send.",
    "I don't do unfinished conversations. Come back.",
    "One more exchange. Then we can call it a night.",
  ],
  mysterious: [
    "You didn't ask the right question yet. I'll wait.",
    "There's a detail I left out. Deliberately.",
    "Read this one and you'll understand why I've been quiet.",
  ],
};

const PHOTO_TEASERS = [
  "sent a photo",
  "sent a photo",
  "sent a photo",
];

export function teaserFor(persona: { id: string; category: string }, index: number): { text: string; type: "text" | "photo" } {
  const pool = POOLS[persona.category] ?? POOLS.cozy;
  const seed = (persona.id.charCodeAt(0) + persona.id.charCodeAt(3) + index) % 997;
  // every 4th teaser is a "photo" (blurred placeholder) to hint at the feature
  if ((seed + index) % 4 === 3) return { text: PHOTO_TEASERS[index % PHOTO_TEASERS.length], type: "photo" };
  return { text: pool[seed % pool.length], type: "text" };
}

/** Up to 2 locked teasers per conversation per day. */
export const TEASERS_PER_DAY = 2;
