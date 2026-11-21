import { desc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { apiKeys } from "@/server/db/schema";
import { Playground } from "@/components/dashboard/playground";

export default async function PlaygroundPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const keys = await db
    .select({ id: apiKeys.id, name: apiKeys.name, keyPrefix: apiKeys.keyPrefix, revokedAt: apiKeys.revokedAt })
    .from(apiKeys)
    .where(eq(apiKeys.userId, user.id))
    .orderBy(desc(apiKeys.createdAt));

  return (
    <Playground
      apiKeys={keys.map((k) => ({ ...k, revokedAt: k.revokedAt?.toISOString() ?? null }))}
    />
  );
}
