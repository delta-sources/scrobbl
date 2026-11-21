import { and, eq, gt } from "drizzle-orm";
import type { Route } from "next";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { developerApps, developerAuthTokens } from "@/server/db/schema";
import { getCurrentUser } from "@/server/auth/session";
import { ScrobblLogo } from "@/components/ui/scrobbl-logo";

async function approveAction(formData: FormData) {
  "use server";
  const token = String(formData.get("token") ?? "");
  const apiKey = String(formData.get("api_key") ?? "");
  const user = await getCurrentUser();
  if (!user) redirect(`/signin?next=/api/auth?api_key=${encodeURIComponent(apiKey)}&token=${encodeURIComponent(token)}`);

  const [row] = await db
    .select()
    .from(developerAuthTokens)
    .where(and(eq(developerAuthTokens.token, token), eq(developerAuthTokens.apiKey, apiKey), gt(developerAuthTokens.expiresAt, new Date())))
    .limit(1);
  if (!row) redirect("/api/auth?error=invalid_token" as Route);

  await db.update(developerAuthTokens).set({ authorized: true, userId: user.id }).where(eq(developerAuthTokens.id, row.id));

  const [app] = await db.select().from(developerApps).where(eq(developerApps.apiKey, apiKey)).limit(1);
  if (app?.callbackUrl) {
    const cb = new URL(app.callbackUrl);
    cb.searchParams.set("token", token);
    redirect(cb.toString() as Route);
  }
  redirect(`/api/auth?approved=1&token=${encodeURIComponent(token)}` as Route);
}

export default async function ApiAuthPage({
  searchParams,
}: {
  searchParams: Promise<{ api_key?: string; token?: string; approved?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const apiKey = sp.api_key ?? "";
  const token = sp.token ?? "";
  const user = await getCurrentUser();

  if (sp.approved) {
    return (
      <main className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-[28px] p-8 border border-gray-100 shadow-sm text-center">
          <ScrobblLogo size={42} className="mx-auto" />
          <h1 className="mt-4 text-xl font-semibold text-gray-900">Access granted</h1>
          <p className="text-sm text-gray-500 mt-2">You can return to the application. Token: <code className="font-mono text-xs bg-[#F7F8FA] px-1.5 py-0.5 rounded">{sp.token}</code></p>
        </div>
      </main>
    );
  }

  if (!apiKey || !token) {
    return (
      <main className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-[28px] p-8 border border-gray-100 shadow-sm text-center">
          <h1 className="text-xl font-semibold text-gray-900">Invalid request</h1>
          <p className="text-sm text-gray-500 mt-2">Missing api_key or token.</p>
        </div>
      </main>
    );
  }

  const [app] = await db.select().from(developerApps).where(eq(developerApps.apiKey, apiKey)).limit(1);
  const [tokenRow] = await db
    .select()
    .from(developerAuthTokens)
    .where(and(eq(developerAuthTokens.token, token), eq(developerAuthTokens.apiKey, apiKey), gt(developerAuthTokens.expiresAt, new Date())))
    .limit(1);

  if (!app || !tokenRow) {
    return (
      <main className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-[28px] p-8 border border-gray-100 shadow-sm text-center">
          <h1 className="text-xl font-semibold text-gray-900">Invalid or expired token</h1>
          <p className="text-sm text-gray-500 mt-2">The authorization request is invalid or has expired.</p>
        </div>
      </main>
    );
  }

  if (!user) {
    redirect(`/signin`);
  }

  return (
    <main className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-[28px] p-8 border border-gray-100 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <ScrobblLogo size={42} />
          <h1 className="mt-4 text-xl font-semibold text-gray-900">Authorize application</h1>
          <p className="text-sm text-gray-500 mt-2">
            <span className="font-medium text-gray-700">{app.name}</span> wants to access your Scrobbl account.
          </p>
        </div>
        <div className="mt-6 bg-[#F7F8FA] rounded-2xl p-4 text-sm text-gray-600 space-y-1">
          <div><span className="text-gray-400">App:</span> {app.name}</div>
          {app.description ? <div><span className="text-gray-400">Description:</span> {app.description}</div> : null}
          <div><span className="text-gray-400">Signed in as:</span> {user.username}</div>
        </div>
        <form action={approveAction} className="mt-6 flex gap-3">
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="api_key" value={apiKey} />
          <button type="submit" className="flex-1 bg-[#2A7A5D] hover:bg-[#23664E] text-white font-semibold text-sm py-3 rounded-full transition">Yes, allow access</button>
          <a href="/dashboard" className="flex-1 text-center border border-gray-200 text-gray-600 font-semibold text-sm py-3 rounded-full hover:bg-gray-50 transition">Cancel</a>
        </form>
      </div>
    </main>
  );
}
