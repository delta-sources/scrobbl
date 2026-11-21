"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "../db";
import { spotifyAccounts } from "../db/schema";
import { getCurrentUser } from "../auth/session";

export async function disconnectSpotifyAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await db.delete(spotifyAccounts).where(eq(spotifyAccounts.userId, user.id));
  revalidatePath("/dashboard/providers");
  revalidatePath("/dashboard/spotify");
  revalidatePath("/dashboard");
}

export async function syncSpotifyAction(): Promise<{ ok: boolean; syncedAt: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, syncedAt: "" };
  revalidatePath("/dashboard");
  return { ok: true, syncedAt: new Date().toLocaleTimeString() };
}
