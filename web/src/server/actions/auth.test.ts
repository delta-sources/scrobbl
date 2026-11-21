import { beforeEach, describe, expect, it, vi } from "vitest";

const mockInsert = vi.fn();
const mockSelect = vi.fn();
const mockFrom = vi.fn();
const mockWhere = vi.fn();
const mockLimit = vi.fn();
const mockValues = vi.fn();
const mockReturning = vi.fn();

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Map([["x-forwarded-for", "127.0.0.1"]])),
  cookies: vi.fn(async () => ({ get: vi.fn(), set: vi.fn() })),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => { throw new Error(`REDIRECT:${url}`); }),
}));

vi.mock("@/server/db", () => ({
  db: {
    select: (...args: unknown[]) => { mockSelect(...args); return { from: (...a: unknown[]) => { mockFrom(...a); return { where: (...b: unknown[]) => { mockWhere(...b); return { limit: mockLimit }; } }; } }; },
    insert: (...args: unknown[]) => { mockInsert(...args); return { values: (...a: unknown[]) => { mockValues(...a); return { returning: mockReturning }; } }; },
  },
}));

vi.mock("@/server/db/schema", () => ({ users: { id: "id", username: "username" } }));
vi.mock("@/server/auth/session", () => ({ createSession: vi.fn(async () => undefined), deleteSession: vi.fn(async () => undefined), getCurrentUser: vi.fn(async () => null) }));
vi.mock("@/server/auth/password", () => ({ hashPassword: vi.fn(async () => "hashed"), verifyPassword: vi.fn(async () => true) }));
vi.mock("@/server/auth/rate-limit", () => ({ checkRateLimit: vi.fn(() => true) }));

import { signinAction, signupAction, logoutAction } from "./auth";
import { createSession, deleteSession } from "@/server/auth/session";
import { verifyPassword } from "@/server/auth/password";

describe("auth actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registers a new user and creates a session", async () => {
    mockLimit.mockResolvedValueOnce([]);
    mockReturning.mockResolvedValueOnce([{ id: "user-1" }]);
    const fd = new FormData();
    fd.set("username", "alice");
    fd.set("password", "password123");
    fd.set("confirmPassword", "password123");
    await expect(signupAction({}, fd)).rejects.toThrow("REDIRECT:/dashboard");
    expect(createSession).toHaveBeenCalledWith("user-1");
  });

  it("rejects invalid login credentials", async () => {
    mockLimit.mockResolvedValueOnce([]);
    const fd = new FormData();
    fd.set("username", "alice");
    fd.set("password", "wrongpass");
    const result = await signinAction({}, fd);
    expect(result.error).toBe("Invalid username or password");
  });

  it("signs in valid user and creates session", async () => {
    mockLimit.mockResolvedValueOnce([{ id: "user-1", username: "alice", passwordHash: "hashed" }]);
    const fd = new FormData();
    fd.set("username", "alice");
    fd.set("password", "password123");
    await expect(signinAction({}, fd)).rejects.toThrow("REDIRECT:/dashboard");
    expect(verifyPassword).toHaveBeenCalled();
    expect(createSession).toHaveBeenCalledWith("user-1");
  });

  it("logs out and redirects to signin", async () => {
    await expect(logoutAction()).rejects.toThrow("REDIRECT:/signin");
    expect(deleteSession).toHaveBeenCalled();
  });
});
