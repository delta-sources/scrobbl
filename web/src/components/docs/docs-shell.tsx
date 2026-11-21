"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { ArrowRight, Book, Code, Key, Music, Play, Warning } from "reicon-react";
import { ScrobblLogo } from "@/components/ui/scrobbl-logo";
import { DOC_PACKAGES, METHOD_DOCS } from "@/lib/api-docs";
import { cn } from "@/lib/utils";

const guides = [
  { href: "/api", label: "Introduction", icon: Book },
  { href: "/api/getting-started", label: "Getting Started", icon: ArrowRight },
  { href: "/api/authentication", label: "Authentication", icon: Key },
  { href: "/api/scrobbling", label: "Scrobbling", icon: Play },
  { href: "/api/extension", label: "Browser Extension", icon: Music },
  { href: "/api/rest", label: "REST & Formats", icon: Code },
  { href: "/api/errors", label: "Error Codes", icon: Warning },
  { href: "/api/playground", label: "Playground", icon: Play },
] as const;

export function DocsShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-gray-900">
      <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/api" className="flex items-center gap-2.5">
            <ScrobblLogo size={32} />
            <span className="font-bold tracking-tight text-gray-900">Scrobbl</span>
            <span className="rounded-full bg-[#93C4B1]/20 px-2 py-0.5 text-[11px] font-semibold text-[#2A7A5D]">API Docs</span>
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/dashboard/developer" className="text-gray-500 hover:text-[#2A7A5D]">Developer Console</Link>
            <Link href="/dashboard" className="rounded-full bg-[#2A7A5D] px-4 py-2 font-medium text-white hover:bg-[#23664E]">Dashboard</Link>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1400px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="hidden lg:block lg:sticky lg:top-[73px] lg:h-[calc(100vh-73px-3rem)] lg:overflow-y-auto pr-2 [&::-webkit-scrollbar]:hidden">
          <nav className="space-y-6">
            <div>
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Guides</p>
              <div className="mt-2 space-y-1">
                {guides.map((g) => {
                  const Icon = g.icon;
                  const active = pathname === g.href;
                  return (
                    <Link key={g.href} href={g.href} className={cn("flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition", active ? "bg-[#93C4B1]/20 text-[#2A7A5D] font-medium" : "text-gray-600 hover:bg-white hover:text-gray-900")}>
                      <Icon weight="Filled" className="h-4 w-4" />
                      {g.label}
                    </Link>
                  );
                })}
              </div>
            </div>
            {DOC_PACKAGES.map((pkg) => (
              <div key={pkg}>
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">{pkg}</p>
                <div className="mt-2 space-y-0.5">
                  {METHOD_DOCS.filter((m) => m.package === pkg).map((m) => {
                    const href = `/api/show/${m.id}`;
                    const active = pathname === href;
                    return (
                      <Link key={m.id} href={href as Route} className={cn("block rounded-xl px-3 py-1.5 text-sm transition", active ? "bg-[#93C4B1]/20 text-[#2A7A5D] font-medium" : "text-gray-600 hover:bg-white hover:text-gray-900")}>
                        {m.id}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
