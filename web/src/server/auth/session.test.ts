import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieStore = { get: vi.fn(), set: vi.fn() };
const mockInsert = vi.fn();
const mockValues = vi.fn();
const mockDelete = vi.fn();
const mockWhere = vi.fn();
const mockSelect = vi.fn();
const mockFrom = vi.fn();
const mockInnerJoin = vi.fn();
const mockLimit = vi.fn();
const mockUpdate = vi.fn();
const mockSet = vi.fn();

vi.mock("next/headers", () => ({ cookies: vi.fn(async () => cookieStore) }));
vi.mock("@/server/env", () => ({ getEnv: () => ({ NODE_ENV: "test", DATABASE_URL: "postgres://localhost/test", SESSION_SECRET: "x".repeat(32), APP_URL: "http://localhost:3001", API_BASE_URL: "http://localhost:3000", SPOTIFY_CLIENT_ID: "x", SPOTIFY_CLIENT_SECRET: "x", SPOTIFY_REDIRECT_URI: "http://localhost/cb" }) }));
vi.mock("@/server/db", () => ({
  db: {
    insert: (...args: unknown[]) => { mockInsert(...args); return { values: (...a: unknown[]) => { mockValues(...a); return Promise.resolve(); } }; },
    delete: (...args: unknown[]) => { mockDelete(...args); return { where: (...a: unknown[]) => { mockWhere(...a); return Promise.resolve(); } }; },
    select: (...args: unknown[]) => { mockSelect(...args); return { from: (...a: unknown[]) => { mockFrom(...a); return { innerJoin: (...b: unknown[]) => { mockInnerJoin(...b); return { where: (...c: unknown[]) => { mockWhere(...c); return { limit: mockLimit }; } }; } }; } }; },
    update: (...args: unknown[]) => { mockUpdate(...args); return { set: (...a: unknown[]) => { mockSet(...a); return { where: (...b: unknown[]) => { mockWhere(...b); return Promise.resolve(); } }; } }; },
  },
}));
vi.mock("@/server/db/schema", () => ({ dashboardSessions: { id: "id", sessionTokenHash: "sessionTokenHash", userId: "userId", expiresAt: "expiresAt" }, users: { id: "id" } }));

import { createSession, deleteSession, getCurrentUser } from "./session";

describe("sessions", () => {
  beforeEach(() => { vi.clearAllMocks(); cookieStore.get.mockReturnValue(undefined); });

  it("creates a session and sets cookie", async () => {
    await createSession("user-1");
    expect(mockInsert).toHaveBeenCalled();
    expect(cookieStore.set).toHaveBeenCalled();
  });

  it("deletes session and clears cookie", async () => {
    cookieStore.get.mockReturnValue({ value: "token" });
    await deleteSession();
    expect(mockDelete).toHaveBeenCalled();
    expect(cookieStore.set).toHaveBeenCalled();
  });

  it("returns null when no session cookie", async () => {
    cookieStore.get.mockReturnValue(undefined);
    const user = await getCurrentUser();
    expect(user).toBeNull();
  });
});
