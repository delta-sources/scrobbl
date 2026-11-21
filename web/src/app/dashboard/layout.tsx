import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { Sidebar } from "@/components/dashboard/sidebar";
import { MobileNav } from "@/components/dashboard/mobile-nav";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  return (
    <div className="min-h-screen lg:h-screen w-full bg-[#2A7A5D] flex flex-col lg:flex-row lg:overflow-hidden font-sans">
      <div className="hidden lg:flex">
        <Sidebar username={user.username} avatarUrl={user.avatarUrl} />
      </div>
      <div className="lg:hidden px-5 pt-5 pb-2 text-white shrink-0">
        <div className="flex items-center justify-between mb-3">
          <span className="font-semibold text-lg tracking-tight">Scrobbl</span>
          <div className="flex items-center gap-2">
            <ThemeToggle className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition" />
            <span className="text-xs text-white/70 truncate max-w-[8rem]">{user.username}</span>
          </div>
        </div>
        <MobileNav />
      </div>
      <main className="workspace-themed flex-1 bg-[#F7F8FA] rounded-t-[28px] lg:rounded-l-[28px] lg:rounded-r-none p-5 lg:px-8 lg:py-6 flex flex-col min-h-0 lg:overflow-hidden min-w-0">
        <div className="max-w-6xl mx-auto w-full h-full min-h-0 flex flex-col">{children}</div>
      </main>
    </div>
  );
}
