import { clsx } from "clsx";
import Link from "next/link";

/* Primitives per replica/design/components.md. Roles only — no raw hex. */

const btn = {
  primary: "bg-accent text-on-accent hover:opacity-90",
  secondary: "bg-surface-2 text-text hover:opacity-90",
  ghost: "bg-transparent text-text hover:bg-surface",
  danger: "bg-danger text-white hover:opacity-90",
};

export function Button({
  variant = "primary", size = "md", className, children, ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof btn; size?: "sm" | "md" | "lg" }) {
  return (
    <button
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-md font-semibold outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-40",
        btn[variant],
        size === "sm" && "min-h-8 px-3 text-sm",
        size === "md" && "min-h-10 px-4 text-sm",
        size === "lg" && "min-h-11 px-5 text-base",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  href, variant = "primary", className, children,
}: { href: string; variant?: keyof typeof btn; className?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={clsx(
      "inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-accent",
      btn[variant], className,
    )}>
      {children}
    </Link>
  );
}

export function Input({ label, error, className, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const id = rest.id ?? rest.name;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={clsx(
          "mt-1.5 min-h-11 w-full rounded-md bg-surface px-3 text-base outline-none focus-visible:ring-2",
          error ? "focus-visible:ring-danger" : "focus-visible:ring-accent", className,
        )}
        {...rest}
      />
      {error ? <p id={`${id}-error`} className="mt-1 text-sm text-danger">{error}</p> : null}
    </div>
  );
}

export function Avatar({ name, url, size = 40 }: { name: string; url?: string | null; size?: number }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full bg-surface-2 font-semibold text-muted"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function Chip({ label, selected, onToggle }: { label: string; selected?: boolean; onToggle?: () => void }) {
  const cls = clsx(
    "rounded-pill px-3 py-1 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-accent",
    selected ? "bg-accent-soft text-text ring-1 ring-accent" : "bg-surface-2 text-muted",
  );
  return onToggle ? (
    <button type="button" aria-pressed={selected} onClick={onToggle} className={cls}>{label}</button>
  ) : (
    <span className={cls}>{label}</span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx("animate-pulse rounded-md bg-surface-2", className)} />;
}
