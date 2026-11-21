import { getCurrentUser } from "@/server/auth/session";
import { SettingsManager } from "@/components/dashboard/settings-manager";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  return <SettingsManager username={user.username} avatarUrl={user.avatarUrl} createdAt={user.createdAt.toISOString()} isPublic={user.isPublic} />;
}
