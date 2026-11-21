import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { db } from "../db";
import { dashboardSessions, users } from "../db/schema";
import { getEnv } from "../env";

const COOKIE_NAME = "scrobbl_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function cookieOptions(expiresAt: Date) {
  const env = getEnv();
  return {
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires: expiresAt,
  };
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(dashboardSessions).values({
    userId,
    sessionTokenHash: tokenHash,
    expiresAt,
    lastSeenAt: new Date(),
  });
  const store = await cookies();
  store.set({ ...cookieOptions(expiresAt), value: token });
}

export async function deleteSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) {
    await db.delete(dashboardSessions).where(eq(dashboardSessions.sessionTokenHash, hashToken(token)));
  }
  store.set({ ...cookieOptions(new Date(0)), value: "", maxAge: 0 });
}

export interface SessionUser {
  id: string;
  username: string;
  createdAt: Date;
  updatedAt: Date;
  passwordHash: string | null;
  avatarUrl: string | null;
  isPublic: boolean;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const tokenHash = hashToken(token);
  const now = new Date();
  const [row] = await db
    .select({
      sessionId: dashboardSessions.id,
      userId: users.id,
      username: users.username,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
      passwordHash: users.passwordHash,
      avatarUrl: users.avatarUrl,
      isPublic: users.isPublic,
      expiresAt: dashboardSessions.expiresAt,
    })
    .from(dashboardSessions)
    .innerJoin(users, eq(dashboardSessions.userId, users.id))
    .where(and(eq(dashboardSessions.sessionTokenHash, tokenHash), gt(dashboardSessions.expiresAt, now)))
    .limit(1);

  if (!row) return null;

  await db.update(dashboardSessions).set({ lastSeenAt: now }).where(eq(dashboardSessions.id, row.sessionId));
  return {
    id: row.userId,
    username: row.username,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    passwordHash: row.passwordHash,
    avatarUrl: row.avatarUrl,
    isPublic: row.isPublic,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}
