import { getMe } from "@/lib/data";
import { supabaseServer } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui";
import { AppNav } from "@/components/AppNav";
import { AccountActions } from "@/components/AccountActions";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3.5">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}

export default async function Settings() {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/auth/sign-in");
  const me = await getMe(auth.user.id);

  async function signOut() {
    "use server";
    const store = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => store.getAll(), setAll: (l) => l.forEach(({ name, value, options }) => store.set(name, value, options)) } },
    );
    await supabase.auth.signOut();
    redirect("/auth/sign-in");
  }

  return (
    <main className="mx-auto max-w-2xl px-4 pb-24 pt-4">
      <header className="flex items-center justify-between py-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">Kithra</p>
          <h1 className="text-lg font-semibold">Settings</h1>
        </div>
        <AppNav />
      </header>

      <section className="mt-4 overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
        <div className="divide-y divide-border">
          <Row label="Plan" value={me.entitlement.tier === "premium" ? "Premium" : "Free"} />
          <Row label="Messages today" value={`${me.usage.msgsSent}${me.usage.remaining === null ? " · unlimited" : ` of 25`}`} />
        </div>
      </section>

      <div className="mt-4 grid gap-3">
        <a
          href="/upgrade"
          className="flex min-h-11 items-center justify-center rounded-md bg-accent font-semibold text-on-accent hover:brightness-105"
        >
          {me.entitlement.tier === "premium" ? "Manage subscription" : "Upgrade to Premium"}
        </a>
        <form action={signOut}>
          <Button variant="secondary" type="submit" className="w-full">Sign out</Button>
        </form>
      </div>

      <section className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Data & privacy</h2>
        <AccountActions />
      </section>

      <p className="mt-8 text-xs text-muted">
        <a href="/legal/privacy" className="underline-offset-2 hover:underline">Privacy</a> ·{" "}
        <a href="/legal/terms" className="underline-offset-2 hover:underline">Terms</a> · AI personas · 18+
      </p>
    </main>
  );
}
