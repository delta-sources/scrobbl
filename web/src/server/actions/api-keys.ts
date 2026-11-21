"use server";

import { createHash, randomBytes } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "../db";
import { apiKeys } from "../db/schema";
import { getCurrentUser } from "../auth/session";

const createSchema = z.object({ name: z.string().trim().min(1).max(80) });

function hashApiKey(apiKey: string): string {
  return createHash("sha256").update(apiKey).digest("hex");
}

export type CreateApiKeyState = { error?: string; apiKey?: string; keyId?: string };

export async function createApiKeyAction(_: CreateApiKeyState, formData: FormData): Promise<CreateApiKeyState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };
  const parsed = createSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid name" };

  const apiKey = `scb_${randomBytes(32).toString("base64url")}`;
  const keyHash = hashApiKey(apiKey);
  const keyPrefix = apiKey.slice(0, 12);
  const [row] = await db.insert(apiKeys).values({
    userId: user.id,
    name: parsed.data.name,
    keyHash,
    keyPrefix,
  }).returning({ id: apiKeys.id });
  if (!row) return { error: "Failed to create API key" };
  revalidatePath("/dashboard/api-keys");
  revalidatePath("/dashboard");
  return { apiKey, keyId: row.id };
}

export async function revokeApiKeyAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db.update(apiKeys).set({ revokedAt: new Date() }).where(and(eq(apiKeys.id, id), eq(apiKeys.userId, user.id), isNull(apiKeys.revokedAt)));
  revalidatePath("/dashboard/api-keys");
  revalidatePath("/dashboard");
}
