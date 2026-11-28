import { clsx } from "clsx";
import Link from "next/link";

/* Primitives per replica/design/components.md. Roles only — no raw hex. */

const btn = {
  primary: "bg-accent text-on-accent hover:brightness-105 active:scale-[.98]",
  secondary: "bg-surface-2 text-text hover:brightness-[.98] active:scale-[.98]",
  ghost: "bg-transparent text-text hover:bg-surface-2",
  danger: "bg-danger text-white hover:brightness-105",
};

export function Button({
  variant = "primary", size = "md", className, children, ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof btn; size?: "sm" | "md" | "lg" }) {
  return (
    <button
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-md font-semibold outline-none transition-[transform,filter] duration-150 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:opacity-40",
        btn[variant],
        size === "sm" && "min-h-8 px-3 text-sm",
        size === "md" && "min-h-10 px-4 text-sm",
        size === "lg" && "min-h-12 px-5 text-base",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  href, variant = "primary", size = "md", className, children,
}: { href: string; variant?: keyof typeof btn; size?: "sm" | "md" | "lg"; className?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={clsx(
      "inline-flex items-center justify-center gap-2 rounded-md font-semibold outline-none transition-[transform,filter] duration-150 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
      btn[variant],
      size === "md" && "min-h-10 px-4 text-sm",
      size === "lg" && "min-h-12 px-5 text-base",
      className,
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
          "mt-1.5 min-h-11 w-full rounded-md border border-border bg-surface px-3 text-base outline-none transition-colors focus-visible:ring-2",
          error ? "focus-visible:ring-danger" : "focus-visible:ring-accent", className,
        )}
        {...rest}
      />
      {error ? <p id={`${id}-error`} className="mt-1 text-sm text-danger">{error}</p> : null}
    </div>
  );
}

const GRADIENTS: [string, string][] = [
  ["#c2644a", "#8c3b2b"],
  ["#b57a3a", "#7c4a1c"],
  ["#7c9067", "#465c39"],
  ["#8d6a86", "#543b52"],
  ["#6f879d", "#3d5266"],
  ["#a86a58", "#5e3327"],
  ["#7f7a4a", "#4d4a26"],
];

export function avatarGradient(name: string): [string, string] {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 997;
  return GRADIENTS[h % GRADIENTS.length];
}

export function Avatar({ name, url, size = 40, className }: { name: string; url?: string | null; size?: number; className?: string }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" width={size} height={size} className={clsx("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />;
  }
  const [a, b] = avatarGradient(name);
  return (
    <span
      aria-hidden
      className={clsx("flex shrink-0 items-center justify-center rounded-full font-semibold text-white shadow-inner", className)}
      style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, ${a}, ${b})` }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function Chip({ label, selected, href }: { label: string; selected?: boolean; href?: string }) {
  const cls = clsx(
    "rounded-pill px-3 py-1.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent",
    selected ? "bg-text text-bg" : "bg-surface text-muted hover:bg-surface-2",
  );
  return href ? <Link href={href} className={cls}>{label}</Link> : <span className={cls}>{label}</span>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx("animate-pulse rounded-md bg-surface-2", className)} />;
}

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "accent" | "premium" }) {
  return (
    <span className={clsx(
      "inline-flex items-center rounded-pill px-2 py-0.5 text-[10px] font-semibold tracking-wide",
      tone === "neutral" && "bg-surface-2 text-muted",
      tone === "accent" && "bg-accent-soft text-text",
      tone === "premium" && "bg-text text-bg",
    )}>
      {children}
    </span>
  );
}
