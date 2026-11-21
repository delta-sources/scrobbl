import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => { throw new Error(`REDIRECT:${url}`); }),
}));
vi.mock("@/server/auth/session", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/components/dashboard/sidebar", () => ({ Sidebar: () => null }));
vi.mock("@/components/dashboard/mobile-nav", () => ({ MobileNav: () => null }));

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import DashboardLayout from "./layout";

describe("protected dashboard routes", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("redirects unauthenticated users to signin", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    await expect(DashboardLayout({ children: "ok" })).rejects.toThrow("REDIRECT:/signin");
    expect(redirect).toHaveBeenCalledWith("/signin");
  });
});
