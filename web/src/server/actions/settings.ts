"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "../db";
import { users } from "../db/schema";
import { getCurrentUser, deleteSession } from "../auth/session";
import { hashPassword, verifyPassword } from "../auth/password";

export type SettingsState = { error?: string; success?: string };

const usernameSchema = z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9_-]+$/, "Username may contain letters, numbers, underscores, and hyphens");
const passwordSchema = z.string().min(8).max(128);

export async function changeUsernameAction(_: SettingsState, formData: FormData): Promise<SettingsState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };
  const parsed = usernameSchema.safeParse(formData.get("username"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid username" };
  if (parsed.data === user.username) return { error: "That is already your username" };

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.username, parsed.data)).limit(1);
  if (existing.length > 0 && existing[0]?.id !== user.id) return { error: "Username is already taken" };

  await db.update(users).set({ username: parsed.data, updatedAt: new Date() }).where(eq(users.id, user.id));
  revalidatePath("/dashboard", "layout");
  return { success: "Username updated" };
}

export async function changePasswordAction(_: SettingsState, formData: FormData): Promise<SettingsState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!user.passwordHash) return { error: "Password is not set for this account" };
  const ok = await verifyPassword(user.passwordHash, currentPassword);
  if (!ok) return { error: "Current password is incorrect" };

  const parsed = passwordSchema.safeParse(newPassword);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid password" };
  if (newPassword !== confirmPassword) return { error: "Passwords do not match" };

  const passwordHash = await hashPassword(newPassword);
  await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, user.id));
  return { success: "Password updated" };
}

export async function deleteAccountAction(_: SettingsState, formData: FormData): Promise<SettingsState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };
  const confirmation = String(formData.get("confirmation") ?? "").trim();
  if (confirmation !== user.username) return { error: "Username confirmation does not match" };

  await db.delete(users).where(eq(users.id, user.id));
  await deleteSession();
  redirect("/signin");
}

const avatarSchema = z.string().max(700000).regex(/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/, "Invalid image data");

export async function updateAvatarAction(_: SettingsState, formData: FormData): Promise<SettingsState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };
  const avatarUrl = String(formData.get("avatarUrl") ?? "");
  const parsed = avatarSchema.safeParse(avatarUrl);
  if (!parsed.success) return { error: "Invalid image. Please upload a PNG, JPG, or WebP under 2MB." };
  await db.update(users).set({ avatarUrl: parsed.data, updatedAt: new Date() }).where(eq(users.id, user.id));
  revalidatePath("/dashboard", "layout");
  return { success: "Profile photo updated" };
}

export async function removeAvatarAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await db.update(users).set({ avatarUrl: null, updatedAt: new Date() }).where(eq(users.id, user.id));
  revalidatePath("/dashboard", "layout");
}

export async function updatePublicProfileAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const isPublic = formData.get("isPublic") === "true";
  await db.update(users).set({ isPublic, updatedAt: new Date() }).where(eq(users.id, user.id));
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/u/${user.username}`);
}
