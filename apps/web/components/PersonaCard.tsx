import { Avatar, Chip } from "./ui";
import type { Persona } from "@repo/types";

export function PersonaCard({ persona, href }: { persona: Persona; href: string }) {
  return (
    <a
      href={href}
      className="group block rounded-lg border border-border bg-surface p-4 shadow-card outline-none transition-[transform,box-shadow] hover:shadow-pop focus-visible:ring-2 focus-visible:ring-accent active:scale-[.99]"
      style={{ transitionDuration: "var(--duration-base)", transitionTimingFunction: "var(--ease-out-soft)" }}
    >
      <div className="flex items-center gap-3">
        <Avatar name={persona.name} url={persona.avatarUrl} size={48} />
        <div className="min-w-0">
          <p className="truncate text-base font-semibold">
            {persona.name}
            <span className="ml-2 rounded-pill bg-surface-2 px-1.5 py-0.5 align-middle text-[10px] font-medium text-muted">AI</span>
          </p>
          <p className="truncate text-sm text-muted">{persona.tagline}</p>
        </div>
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-muted">{persona.bio}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {persona.vibeTags.slice(0, 3).map((t) => <Chip key={t} label={t} />)}
      </div>
    </a>
  );
}
