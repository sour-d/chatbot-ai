import { Suspense } from "react";
import { Search } from "lucide-react";
import { PersonaCard } from "@/components/PersonaCard";
import { AppNav } from "@/components/AppNav";
import { Chip, Skeleton } from "@/components/ui";
import { listPersonas, getMe, getBlockedPersonaIds } from "@/lib/data";
import { supabaseServer } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import type { Persona } from "@repo/types";

export const dynamic = "force-dynamic";

const CATEGORIES = ["all", "cozy", "edge", "playful", "intellectual", "bold", "calm", "ambitious", "mysterious"];

function filterPersonas(personas: Persona[], q?: string, cat?: string): Persona[] {
  const needle = (q ?? "").trim().toLowerCase();
  return personas.filter((p) => {
    if (cat && cat !== "all" && p.category !== cat) return false;
    if (!needle) return true;
    return [p.name, p.tagline, ...p.vibeTags].some((s) => s.toLowerCase().includes(needle));
  });
}

async function PersonaGrid({ q, cat, userId }: { q?: string; cat?: string; userId: string }) {
  const [personas, blocked] = await Promise.all([listPersonas(), getBlockedPersonaIds(userId)]);
  const shown = filterPersonas(personas, q, cat).filter((p) => !blocked.has(p.id));
  if (shown.length === 0) {
    return (
      <div className="mt-16 rounded-2xl border border-dashed border-border p-10 text-center">
        <p className="text-base font-medium">No one matches that</p>
        <p className="mt-1 text-sm text-muted">Try a different name or vibe.</p>
        <a href="/discover" className="mt-4 inline-flex min-h-9 items-center rounded-pill bg-surface-2 px-4 text-sm font-medium">Clear filters</a>
      </div>
    );
  }
  return (
    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {shown.map((p) => <PersonaCard key={p.id} persona={p} href={`/persona/${p.id}`} />)}
    </div>
  );
}

function GridSkeleton() {
  return (
    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-border bg-surface">
          <Skeleton className="h-24 rounded-none" />
          <div className="space-y-2 p-4">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function Discover({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string }> }) {
  const { q, cat } = await searchParams;
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/auth/sign-in");
  const me = await getMe(auth.user.id);
  if (!me.adult) redirect("/auth/age");

  const activeCat = cat ?? "all";

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-4">
      <header className="flex items-center justify-between py-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">Kithra</p>
          <h1 className="text-lg font-semibold">Discover</h1>
        </div>
        <AppNav />
      </header>

      <section className="mt-4 overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8">
        <div className="max-w-xl">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Text someone real.</h2>
          <p className="mt-2 text-sm text-muted sm:text-base">
            People with jobs, opinions and plans of their own. They text back like humans, disagree when they mean it,
            and romance only happens if it&apos;s earned. AI personas — never pretending otherwise.
          </p>
        </div>
        <form role="search" className="relative mt-5 max-w-xl">
          <Search size={16} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search" name="q" defaultValue={q} placeholder="Search by name or vibe…"
            aria-label="Search personas"
            className="min-h-12 w-full rounded-pill border border-border bg-bg pl-11 pr-4 text-base outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-accent"
          />
          {cat ? <input type="hidden" name="cat" value={cat} /> : null}
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <Chip
              key={c}
              label={c === "all" ? "Everyone" : c}
              selected={activeCat === c}
              href={c === "all" ? `/discover${q ? `?q=${encodeURIComponent(q)}` : ""}` : `/discover?cat=${c}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            />
          ))}
        </div>
      </section>

      <Suspense fallback={<GridSkeleton />}>
        <PersonaGrid q={q} cat={cat} userId={auth.user.id} />
      </Suspense>
    </main>
  );
}
