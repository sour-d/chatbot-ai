import { AppNav } from "@/components/AppNav";
import { Avatar } from "@/components/ui";
import { listCompanions } from "@/lib/data";
import { supabaseServer } from "@/lib/supabase-server";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

function ago(iso: string | null): string {
  if (!iso) return "";
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default async function Companions() {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/auth/sign-in");

  const companions = await listCompanions(auth.user.id);

  return (
    <main className="mx-auto max-w-2xl px-4 pb-24 pt-6">
      <header className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Your companions</h1>
        <AppNav />
      </header>

      {companions.length === 0 ? (
        <div className="mt-24 text-center">
          <p className="text-base font-medium">No one here yet</p>
          <p className="mt-1 text-sm text-muted">Pick someone from Discover and say hello.</p>
          <a href="/discover" className="mt-4 inline-flex min-h-10 items-center rounded-md bg-accent px-4 text-sm font-semibold text-on-accent">
            Browse companions
          </a>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface shadow-card">
          {companions.map((c) => (
            <li key={c.id}>
              <a
                href={`/chat/${c.id}`}
                className="flex items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Avatar name={c.personaName} url={c.avatarUrl} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-base font-semibold">{c.personaName}</span>
                    <span className="shrink-0 text-xs text-muted">{ago(c.lastMessageAt)}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-sm text-muted">
                    {c.preview ?? "You haven't spoken yet — say hi."}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
