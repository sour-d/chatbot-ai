import { getMe } from "@/lib/data";
import { supabaseServer } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui";
import { AppNav } from "@/components/AppNav";
import { AccountActions } from "@/components/AccountActions";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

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
    <main className="mx-auto max-w-2xl px-4 pb-24 pt-6">
      <header className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Settings</h1>
        <AppNav />
      </header>
      <dl className="mt-6 space-y-3 text-sm">
        <div className="flex items-center justify-between rounded-md bg-surface p-4">
          <dt className="text-muted">Plan</dt>
          <dd className="font-medium capitalize">{me.entitlement.tier}</dd>
        </div>
        <div className="flex items-center justify-between rounded-md bg-surface p-4">
          <dt className="text-muted">Messages today</dt>
          <dd className="font-medium">{me.usage.msgsSent}{me.usage.remaining === null ? " · unlimited" : ""}</dd>
        </div>
      </dl>
      <form action={signOut} className="mt-8">
        <Button variant="secondary" type="submit">Sign out</Button>
      </form>
      <a
        href="/upgrade"
        className="mt-3 flex min-h-11 items-center justify-center rounded-md bg-accent font-semibold text-on-accent hover:opacity-90"
      >
        {me.entitlement.tier === "premium" ? "Manage subscription" : "Upgrade to Premium"}
      </a>

      <AccountActions />

      <p className="mt-8 text-xs text-muted">
        <a href="/legal/privacy" className="underline-offset-2 hover:underline">Privacy</a> ·{" "}
        <a href="/legal/terms" className="underline-offset-2 hover:underline">Terms</a> · AI personas · 18+
      </p>
    </main>
  );
}
