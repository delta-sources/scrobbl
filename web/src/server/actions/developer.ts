"use server";

import { randomBytes } from "node:crypto";
import { and, count, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { apiRequestLogs, developerApps } from "@/server/db/schema";
import { getCurrentUser } from "@/server/auth/session";

const appSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).optional(),
  callbackUrl: z.string().trim().url().optional().or(z.literal("")),
});

export type DeveloperState = { error?: string; success?: string; apiKey?: string; sharedSecret?: string };

function hex(bytes = 16) {
  return randomBytes(bytes).toString("hex");
}

export async function createDeveloperAppAction(_: DeveloperState, formData: FormData): Promise<DeveloperState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };
  const parsed = appSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    callbackUrl: formData.get("callbackUrl") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const apiKey = hex(16);
  const sharedSecret = hex(16);
  await db.insert(developerApps).values({
    userId: user.id,
    name: parsed.data.name,
    description: parsed.data.description || null,
    callbackUrl: parsed.data.callbackUrl || null,
    apiKey,
    sharedSecret,
  });
  revalidatePath("/dashboard/developer");
  revalidatePath("/dashboard/api-keys");
  revalidatePath("/developers/keys");
  return { success: "Application created", apiKey, sharedSecret };
}

export async function updateDeveloperAppAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const id = String(formData.get("id") ?? "");
  const parsed = appSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    callbackUrl: formData.get("callbackUrl") ?? "",
  });
  if (!id || !parsed.success) return;
  await db
    .update(developerApps)
    .set({
      name: parsed.data.name,
      description: parsed.data.description || null,
      callbackUrl: parsed.data.callbackUrl || null,
      updatedAt: new Date(),
    })
    .where(and(eq(developerApps.id, id), eq(developerApps.userId, user.id)));
  revalidatePath("/dashboard/developer");
  revalidatePath("/dashboard/api-keys");
  revalidatePath("/developers/keys");
}

export async function regenerateSecretAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db
    .update(developerApps)
    .set({ sharedSecret: hex(16), updatedAt: new Date() })
    .where(and(eq(developerApps.id, id), eq(developerApps.userId, user.id)));
  revalidatePath("/dashboard/developer");
  revalidatePath("/dashboard/api-keys");
  revalidatePath("/developers/keys");
}

export async function regenerateApiKeyAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db
    .update(developerApps)
    .set({ apiKey: hex(16), updatedAt: new Date() })
    .where(and(eq(developerApps.id, id), eq(developerApps.userId, user.id)));
  revalidatePath("/dashboard/developer");
  revalidatePath("/dashboard/api-keys");
  revalidatePath("/developers/keys");
}
