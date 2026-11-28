export type Role = "user" | "assistant" | "system";
export type MessageType = "text" | "voice" | "photo";

export interface Persona {
  id: string;
  name: string;
  tagline: string;
  bio: string;
  vibeTags: string[];
  category: string;
  avatarUrl: string | null;
  introMessage: string;
  modelOverride: string | null;
}

export interface Conversation {
  id: string;
  personaId: string;
  personaName?: string;
  lastMessageAt: string | null;
}

export interface Message {
  id: string;
  conversationId: string;
  role: Role;
  type: MessageType;
  text: string | null;
  imageUrl?: string | null;
  locked?: boolean;
  createdAt: string;
  pending?: boolean; // client-side optimistic state
}

export interface Entitlement {
  tier: "free" | "premium";
  source: "stripe" | "appstore" | "play" | null;
  expiresAt: string | null;
}

export interface UsageToday {
  msgsSent: number;
  remaining: number | null; // null = unlimited (premium)
}

export interface Me {
  id: string;
  displayName: string | null;
  adult: boolean;
  entitlement: Entitlement;
  usage: UsageToday;
}

export const FREE_DAILY_LIMIT = 25;
