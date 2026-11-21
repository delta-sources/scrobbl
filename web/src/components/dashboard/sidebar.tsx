"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { ArrowRight, ChartBar, Key, Music, Play, Settings, Logout } from "reicon-react";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/server/actions/auth";
import { UserAvatar } from "@/components/ui/user-avatar";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const items: { href: Route; label: string; icon: typeof ChartBar }[] = [
  { href: "/dashboard", label: "Overview", icon: ChartBar },
  { href: "/dashboard/providers", label: "Providers", icon: Music },
  { href: "/dashboard/api-keys", label: "API Keys", icon: Key },
  { href: "/dashboard/playground", label: "Playground", icon: Play },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function Sidebar({ username, avatarUrl }: { username: string; avatarUrl: string | null }) {
  const pathname = usePathname();
  return (
    <aside className="w-60 text-white px-5 py-5 flex flex-col justify-between shrink-0 h-full">
      <div>
        <div className="flex items-center gap-3 px-2 mb-6">
          <UserAvatar avatarUrl={avatarUrl} username={username} size="sm" className="bg-white/15 text-white border-white/20" />
          <div>
            <p className="font-semibold text-base leading-tight">Scrobbl</p>
            <p className="text-xs text-white/70 truncate max-w-[9rem]">{username}</p>
          </div>
        </div>

        <nav className="space-y-1 text-sm font-medium">
          {items.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "w-full flex items-center justify-between px-4 py-2.5 rounded-xl transition",
                  active ? "bg-white/15 text-white" : "text-white/75 hover:text-white hover:bg-white/10",
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon weight="Filled" className="w-4 h-4" />
                  {item.label}
                </span>
                {active && <span className="w-2 h-2 rounded-full bg-white" />}
              </Link>
            );
          })}
        </nav>
        <a href={`/u/${username}`} target="_blank" rel="noreferrer" className="mt-4 w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-white/75 hover:text-white hover:bg-white/10 text-sm font-medium transition">
          <span className="flex items-center gap-3"><ArrowRight weight="Filled" className="w-4 h-4" />View Public Profile</span>
        </a>
      </div>

      <div className="mt-4 space-y-2">
        <ThemeToggle showLabel className="w-full flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm text-white/80 hover:text-white hover:bg-white/10 transition" />
        <form action={logoutAction}>
          <button
            type="submit"
            className="w-full bg-white text-[#2A7A5D] font-semibold text-sm py-2.5 px-4 rounded-full flex items-center justify-center gap-2 shadow-sm hover:bg-gray-50 transition"
          >
            <Logout weight="Filled" className="w-4 h-4" />
            Logout
          </button>
        </form>
      </div>
    </aside>
  );
}
