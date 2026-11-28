import { NextRequest } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseServer } from "./supabase-server";

/**
 * Auth for API routes: browser (cookie session) or native (Authorization: Bearer <jwt>).
 * The mobile app uses the bearer path; both resolve to the same RLS-scoped client.
 */
export async function getRequestAuth(req: NextRequest): Promise<{ client: SupabaseClient; user: { id: string; email?: string } | null }> {
  const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (bearer) {
    const client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: `Bearer ${bearer}` } }, auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { data } = await client.auth.getUser(bearer);
    return { client, user: data.user ? { id: data.user.id, email: data.user.email ?? undefined } : null };
  }

  const client = await supabaseServer();
  const { data } = await client.auth.getUser();
  return { client, user: data.user ? { id: data.user.id, email: data.user.email ?? undefined } : null };
}
