import { count, desc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { apiKeys, apiRequestLogs, developerApps } from "@/server/db/schema";
import { ApiKeysManager } from "@/components/dashboard/api-keys-manager";
import { DeveloperAppsManager } from "@/components/dashboard/developer-apps-manager";

export default async function ApiKeysPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const keys = await db
    .select({
      id: apiKeys.id,
      name: apiKeys.name,
      keyPrefix: apiKeys.keyPrefix,
      createdAt: apiKeys.createdAt,
      revokedAt: apiKeys.revokedAt,
      lastUsedAt: apiKeys.lastUsedAt,
    })
    .from(apiKeys)
    .where(eq(apiKeys.userId, user.id))
    .orderBy(desc(apiKeys.createdAt));

  const apps = await db.select().from(developerApps).where(eq(developerApps.userId, user.id)).orderBy(desc(developerApps.createdAt));
  const appItems = await Promise.all(apps.map(async (app) => {
    const [row] = await db.select({ value: count() }).from(apiRequestLogs).where(eq(apiRequestLogs.apiKey, app.apiKey));
    return {
      id: app.id,
      name: app.name,
      description: app.description,
      callbackUrl: app.callbackUrl,
      apiKey: app.apiKey,
      sharedSecret: app.sharedSecret,
      suspended: app.suspended,
      createdAt: app.createdAt.toISOString(),
      requestCount: Number(row?.value ?? 0),
    };
  }));

  return (
    <div className="h-full min-h-0 overflow-y-auto space-y-6 pr-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
      <ApiKeysManager
        keys={keys.map((k) => ({
          ...k,
          createdAt: k.createdAt.toISOString(),
          revokedAt: k.revokedAt?.toISOString() ?? null,
          lastUsedAt: k.lastUsedAt?.toISOString() ?? null,
        }))}
      />
      <DeveloperAppsManager apps={appItems} />
    </div>
  );
}
