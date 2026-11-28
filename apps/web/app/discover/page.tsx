import { Suspense } from "react";
import { Search } from "lucide-react";
import { PersonaCard } from "@/components/PersonaCard";
import { AppNav } from "@/components/AppNav";
import { Skeleton } from "@/components/ui";
import { listPersonas, getMe, getBlockedPersonaIds } from "@/lib/data";
import { supabaseServer } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import type { Persona } from "@repo/types";

export const dynamic = "force-dynamic";

function filterPersonas(personas: Persona[], q?: string): Persona[] {
  const needle = (q ?? "").trim().toLowerCase();
  if (!needle) return personas;
  return personas.filter((p) =>
    [p.name, p.tagline, ...p.vibeTags].some((s) => s.toLowerCase().includes(needle)),
  );
}

async function PersonaGrid({ q, userId }: { q?: string; userId: string }) {
  const [personas, blocked] = await Promise.all([listPersonas(), getBlockedPersonaIds(userId)]);
  const shown = filterPersonas(personas, q).filter((p) => !blocked.has(p.id));
  if (shown.length === 0) {
    return (
      <p className="mt-16 text-center text-sm text-muted">
        No one matches “{q}” yet. Try a different vibe.
      </p>
    );
  }
  return (
    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {shown.map((p) => <PersonaCard key={p.id} persona={p} href={`/persona/${p.id}`} />)}
    </div>
  );
}

export default async function Discover({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/auth/sign-in");
  const me = await getMe(auth.user.id);
  if (!me.adult) redirect("/auth/age");

  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">Kithra</p>
          <h1 className="text-lg font-semibold">Discover</h1>
        </div>
        <AppNav />
      </header>

      <form role="search" className="relative mt-4">
        <Search size={16} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search" name="q" defaultValue={q} placeholder="Search by name or vibe…"
          aria-label="Search personas"
          className="min-h-11 w-full rounded-pill bg-surface pl-10 pr-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
      </form>

      <Suspense fallback={
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-40" />)}
        </div>
      }>
        <PersonaGrid q={q} userId={auth.user.id} />
      </Suspense>
    </main>
  );
}
