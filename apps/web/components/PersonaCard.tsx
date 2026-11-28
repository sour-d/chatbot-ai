import { Avatar, Badge } from "./ui";
import { avatarGradient } from "./ui";
import type { Persona } from "@repo/types";

export function PersonaCard({ persona, href }: { persona: Persona; href: string }) {
  const [a, b] = avatarGradient(persona.name);
  return (
    <a
      href={href}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card outline-none transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-pop focus-visible:ring-2 focus-visible:ring-accent"
    >
      <div
        className="relative h-24"
        style={{ background: `radial-gradient(120% 120% at 20% 0%, ${a} 0%, ${b} 70%)` }}
      >
        <span className="absolute right-3 top-3">
          <Badge tone="neutral">AI</Badge>
        </span>
        <span className="absolute -bottom-6 left-4">
          <Avatar name={persona.name} url={persona.avatarUrl} size={56} className="ring-4 ring-surface" />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4 pt-8">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="truncate text-base font-semibold">{persona.name}</h3>
          <span className="shrink-0 text-[10px] uppercase tracking-wider text-muted">{persona.category}</span>
        </div>
        <p className="mt-0.5 truncate text-sm text-muted">{persona.tagline}</p>
        <p className="mt-2 line-clamp-2 text-sm text-muted/90">{persona.bio}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {persona.vibeTags.slice(0, 3).map((t) => (
            <span key={t} className="rounded-pill bg-surface-2 px-2 py-0.5 text-[11px] text-muted">{t}</span>
          ))}
        </div>
        <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-accent">
          Say hi
          <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
        </span>
      </div>
    </a>
  );
}
