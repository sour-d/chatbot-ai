import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Server-component client (RLS as the signed-in user). */
export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // called from a Server Component render — middleware refreshes instead
          }
        },
      },
    },
  );
}

/** Service-role client — bypasses RLS. Server routes only, never imported client-side. */
export function supabaseAdmin() {
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    cookies: { getAll: () => [], setAll: () => {} },
  });
}
