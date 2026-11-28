import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC = ["/", "/auth", "/design"];

export async function middleware(req: NextRequest) {
  const res = NextResponse.next({ request: req });
  const path = req.nextUrl.pathname;
  if (PUBLIC.some((p) => path.startsWith(p))) {
    if (path === "/" ) {
      const supabase = createServerClient(url(), key(), {
        cookies: { getAll: () => req.cookies.getAll(), setAll: (list) => list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)) },
      });
      const { data } = await supabase.auth.getUser();
      return NextResponse.redirect(new URL(data.user ? "/discover" : "/auth/sign-in", req.url));
    }
    return res;
  }
  const supabase = createServerClient(url(), key(), {
    cookies: { getAll: () => req.cookies.getAll(), setAll: (list) => list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)) },
  });
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.redirect(new URL("/auth/sign-in", req.url));
  return res;
}

function url() { return process.env.NEXT_PUBLIC_SUPABASE_URL!; }
function key() { return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!; }

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|api/webhooks).*)"] };
