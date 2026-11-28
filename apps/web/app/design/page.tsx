import { Button, ButtonLink, Chip, Input, Avatar, Skeleton } from "@/components/ui";
import { FREE_DAILY_LIMIT } from "@repo/types";

/** /design — the primitives page (design-system check). Built before any screen. */
export default function DesignSystem() {
  return (
    <main className="mx-auto max-w-3xl space-y-10 px-4 py-10">
      <header>
        <h1 className="text-lg font-semibold">Design system</h1>
        <p className="mt-1 text-sm text-muted">Primitives from replica/design. Placeholder accent until replica-brand.</p>
      </header>

      <section>
        <h2 className="text-sm font-semibold text-muted">Buttons</h2>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
          <Button size="lg">Large CTA</Button>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-muted">Inputs</h2>
        <div className="mt-3 max-w-sm space-y-4">
          <Input label="Email" placeholder="you@example.com" />
          <Input label="Code" error="That code didn't match." />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-muted">Chips & avatar & skeleton</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Chip label="warm" /><Chip label="witty" selected /><Chip label="poetic" />
          <Avatar name="Maya" size={40} />
          <Skeleton className="h-10 w-32" />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-muted">Limit meter</h2>
        <p className="mt-3 text-sm text-muted">{FREE_DAILY_LIMIT - 20} of {FREE_DAILY_LIMIT} free messages today</p>
        <div className="mt-2 h-1.5 w-56 overflow-hidden rounded-pill bg-surface-2">
          <div className="h-full w-1/5 rounded-pill bg-accent" />
        </div>
      </section>

      <ButtonLink href="/discover">Back to app</ButtonLink>
    </main>
  );
}
