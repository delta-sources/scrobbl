"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { users } from "../db/schema";
import { hashPassword, verifyPassword } from "../auth/password";
import { checkRateLimit } from "../auth/rate-limit";
import { createSession, deleteSession, getCurrentUser } from "../auth/session";

const usernameSchema = z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9_-]+$/, "Username may contain letters, numbers, underscores, and hyphens");
const passwordSchema = z.string().min(8).max(128);

const signupSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  confirmPassword: z.string(),
}).refine((v) => v.password === v.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] });

const signinSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

export type ActionState = { error?: string; success?: string };

async function getIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function signupAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const ip = await getIp();
  if (!checkRateLimit(`signup:${ip}`, 10, 10 * 60 * 1000)) {
    return { error: "Too many attempts. Please try again later." };
  }

  const parsed = signupSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.username, parsed.data.username)).limit(1);
  if (existing.length > 0) {
    return { error: "Username is already taken" };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const [created] = await db.insert(users).values({ username: parsed.data.username, passwordHash }).returning({ id: users.id });
  if (!created) {
    return { error: "Unable to create account" };
  }

  await createSession(created.id);
  redirect("/dashboard");
}

export async function signinAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const ip = await getIp();
  if (!checkRateLimit(`signin:${ip}`, 20, 10 * 60 * 1000)) {
    return { error: "Too many attempts. Please try again later." };
  }

  const parsed = signinSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: "Invalid username or password" };
  }

  const [user] = await db.select().from(users).where(eq(users.username, parsed.data.username)).limit(1);
  if (!user?.passwordHash) {
    return { error: "Invalid username or password" };
  }

  const ok = await verifyPassword(user.passwordHash, parsed.data.password);
  if (!ok) {
    return { error: "Invalid username or password" };
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await deleteSession();
  redirect("/signin");
}

export async function getSessionUser() {
  return getCurrentUser();
}
