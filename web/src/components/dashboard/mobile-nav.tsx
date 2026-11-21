"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { ChartBar, Key, Music, Play, Settings } from "reicon-react";
import { cn } from "@/lib/utils";

const items: { href: Route; label: string; icon: typeof ChartBar }[] = [
  { href: "/dashboard", label: "Overview", icon: ChartBar },
  { href: "/dashboard/providers", label: "Providers", icon: Music },
  { href: "/dashboard/api-keys", label: "Keys", icon: Key },
  { href: "/dashboard/playground", label: "Play", icon: Play },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-2 overflow-x-auto pb-1">
      {items.map((item) => {
        const active = pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs whitespace-nowrap transition",
              active ? "bg-white/15 text-white" : "text-white/70 hover:text-white hover:bg-white/10",
            )}
          >
            <Icon size={14} weight="Filled" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
