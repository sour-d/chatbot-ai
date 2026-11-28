"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, MessageCircle, Settings } from "lucide-react";

const TABS = [
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/companions", label: "Companions", icon: MessageCircle },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex items-center gap-1">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={
              "flex items-center gap-1.5 rounded-md px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent " +
              (active ? "bg-accent-soft font-semibold text-text" : "text-muted hover:bg-surface")
            }
          >
            <Icon size={16} aria-hidden />
            <span className="hidden sm:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
