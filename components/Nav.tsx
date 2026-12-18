"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { currentPerson } from "@/lib/profile";

const TABS = [
  { href: "/", label: "Today", icon: "✓" },
  { href: "/progress", label: "Progress", icon: "↗" },
  { href: "/history", label: "History", icon: "☰" },
  { href: "/plan", label: "Plan", icon: "◎" },
  { href: "/lookups", label: "Lookups", icon: "⚙" },
];

export default function Nav() {
  const path = usePathname();
  const [name, setName] = useState<string | null>(null);
  useEffect(() => setName(currentPerson()?.name ?? null), [path]);
  if (path === "/login" || path === "/who") return null;
  return (
    <nav className="fixed z-10 bottom-0 inset-x-0 sm:bottom-auto sm:top-0 border-t sm:border-t-0 sm:border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur pb-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:pb-0">
      <div className="max-w-2xl mx-auto flex justify-around sm:justify-start sm:gap-2 px-2">
        {TABS.map((t) => {
          const on = t.href === "/" ? path === "/" : path.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={`flex flex-col sm:flex-row items-center gap-0.5 sm:gap-2 px-3 py-2.5 text-xs sm:text-sm font-medium ${on ? "text-[var(--accent)]" : "text-zinc-500"}`}
            >
              <span className="text-lg sm:text-base leading-none">{t.icon}</span>
              {t.label}
            </Link>
          );
        })}
      </div>
      {name && (
        <Link href="/who" className="absolute top-2 right-3 sm:top-2.5 text-xs text-zinc-500 hover:text-[var(--accent)] hidden sm:block">
          {name} · switch
        </Link>
      )}
    </nav>
  );
}
