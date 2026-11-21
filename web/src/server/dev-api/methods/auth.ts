import { randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/server/db";
import { developerAuthTokens, developerSessions, users } from "@/server/db/schema";
import { verifyPassword } from "@/server/auth/password";
import { ApiCompatError } from "../errors";
import { requireParam, requireSignedApp } from "../context";

function hexToken(bytes = 16): string {
  return randomBytes(bytes).toString("hex");
}

export async function authGetToken(params: Record<string, string>) {
  const app = await requireSignedApp(params);
  const token = hexToken(16);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await db.insert(developerAuthTokens).values({ token, apiKey: app.apiKey, expiresAt, authorized: false });
  return { token };
}

export async function authGetSession(params: Record<string, string>) {
  const app = await requireSignedApp(params);
  const token = requireParam(params, "token");
  const [row] = await db
    .select()
    .from(developerAuthTokens)
    .where(and(eq(developerAuthTokens.token, token), eq(developerAuthTokens.apiKey, app.apiKey), gt(developerAuthTokens.expiresAt, new Date())))
    .limit(1);
  if (!row || !row.authorized || !row.userId) throw new ApiCompatError(4, "Unauthorized Token - This token has not been issued");
  const [user] = await db.select().from(users).where(eq(users.id, row.userId)).limit(1);
  if (!user) throw new ApiCompatError(4);

  const sessionKey = hexToken(16);
  await db.insert(developerSessions).values({ sessionKey, userId: user.id, apiKey: app.apiKey, subscriber: 0 });
  await db.delete(developerAuthTokens).where(eq(developerAuthTokens.id, row.id));

  return {
    session: {
      name: user.username,
      key: sessionKey,
      subscriber: "0",
    },
  };
}

export async function authGetMobileSession(params: Record<string, string>) {
  const app = await requireSignedApp(params);
  const username = requireParam(params, "username");
  const password = requireParam(params, "password");
  const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1);
  if (!user?.passwordHash) throw new ApiCompatError(4);
  const ok = await verifyPassword(user.passwordHash, password);
  if (!ok) throw new ApiCompatError(4);

  const sessionKey = hexToken(16);
  await db.insert(developerSessions).values({ sessionKey, userId: user.id, apiKey: app.apiKey, subscriber: 0 });
  return {
    session: {
      name: user.username,
      key: sessionKey,
      subscriber: "0",
    },
  };
}
