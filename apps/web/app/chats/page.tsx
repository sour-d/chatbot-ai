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

export default async function Chats() {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/auth/sign-in");

  const chats = await listCompanions(auth.user.id);

  return (
    <main className="mx-auto max-w-2xl px-4 pb-24 pt-4">
      <header className="flex items-center justify-between py-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">Kithra</p>
          <h1 className="text-lg font-semibold">Chats</h1>
        </div>
        <AppNav />
      </header>

      {chats.length === 0 ? (
        <div className="mt-16 rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="text-base font-medium">No one here yet</p>
          <p className="mt-1 text-sm text-muted">Pick someone from Discover and say hello.</p>
          <a href="/discover" className="mt-4 inline-flex min-h-10 items-center rounded-pill bg-accent px-5 text-sm font-semibold text-on-accent">
            Find people
          </a>
        </div>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {chats.map((c) => (
            <li key={c.id}>
              <a
                href={`/chat/${c.id}`}
                className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-card outline-none transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-pop focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Avatar name={c.personaName} url={c.avatarUrl} size={46} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-base font-semibold">{c.personaName}</span>
                    <span className="shrink-0 text-[11px] text-muted">{ago(c.lastMessageAt)}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-sm text-muted">
                    {c.preview ?? "You haven't spoken yet — say hi."}
                  </span>
                </span>
                <span aria-hidden className="text-muted">›</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
