import { and, eq, gt } from "drizzle-orm";
import { db } from "@/server/db";
import { developerApps, developerSessions, users } from "@/server/db/schema";
import { ApiCompatError } from "./errors";
import { verifyApiSignature } from "./signature";

export async function requireApiApp(params: Record<string, string>) {
  const apiKey = params["api_key"];
  if (!apiKey) throw new ApiCompatError(10);
  const [app] = await db.select().from(developerApps).where(eq(developerApps.apiKey, apiKey)).limit(1);
  if (!app) throw new ApiCompatError(10);
  if (app.suspended) throw new ApiCompatError(26);
  return app;
}

export async function requireSignedApp(params: Record<string, string>) {
  const app = await requireApiApp(params);
  if (!verifyApiSignature(params, app.sharedSecret)) throw new ApiCompatError(13);
  return app;
}

export async function requireSession(params: Record<string, string>) {
  const app = await requireSignedApp(params);
  const sk = params["sk"];
  if (!sk) throw new ApiCompatError(6, "Invalid parameters - Your request is missing a required parameter: sk");
  const [session] = await db
    .select()
    .from(developerSessions)
    .where(and(eq(developerSessions.sessionKey, sk), eq(developerSessions.apiKey, app.apiKey)))
    .limit(1);
  if (!session) throw new ApiCompatError(9);
  const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!user) throw new ApiCompatError(9);
  await db.update(developerSessions).set({ lastUsedAt: new Date() }).where(eq(developerSessions.id, session.id));
  return { app, session, user };
}

export function requireParam(params: Record<string, string>, key: string): string {
  const value = params[key];
  if (!value) throw new ApiCompatError(6, `Invalid parameters - Your request is missing a required parameter: ${key}`);
  return value;
}
