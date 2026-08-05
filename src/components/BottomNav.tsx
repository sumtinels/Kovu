"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface Tab {
  href: string;
  label: string;
  glyph: string;
}

const TABS: Tab[] = [
  { href: "/", label: "Home", glyph: "🏠" },
  { href: "/habits", label: "Habits", glyph: "🐾" },
  { href: "/progress", label: "Progress", glyph: "📈" },
  { href: "/dashboard", label: "Dashboard", glyph: "📅" },
  { href: "/kovu", label: "Kovu", glyph: "🦁" },
  { href: "/profile", label: "Profile", glyph: "👤" },
  { href: "/settings", label: "Settings", glyph: "⚙" },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary" className="bottom-nav">
      {TABS.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`bottom-nav-tab${active ? " bottom-nav-tab-active" : ""}`}
          >
            <span aria-hidden="true">{tab.glyph}</span>
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
