import { desc, eq } from "drizzle-orm";
import { Music } from "reicon-react";
import Link from "next/link";
import { getCurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { scrobbles, spotifyAccounts, tracks } from "@/server/db/schema";
import { disconnectSpotifyAction } from "@/server/actions/spotify";
import { StatusBadge } from "@/components/ui/status-badge";
import { SyncSpotifyButton } from "@/components/dashboard/sync-spotify-button";

function relativeTime(date: Date): string {
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

export default async function ProvidersPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const [account] = await db.select().from(spotifyAccounts).where(eq(spotifyAccounts.userId, user.id)).limit(1);
  const recent = await db
    .select({ id: scrobbles.id, title: tracks.name, artist: tracks.albumArtist, playedAt: scrobbles.playedAt, source: scrobbles.source })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(eq(scrobbles.userId, user.id))
    .orderBy(desc(scrobbles.playedAt))
    .limit(6);

  return (
    <div className="h-full flex flex-col min-h-0 gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-semibold text-gray-800">Providers</h1>
        <p className="text-sm text-gray-500 mt-1">Connect Spotify or use the browser extension to scrobble from other music sources.</p>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <section className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${account ? "bg-[#2A7A5D]/10 text-[#2A7A5D]" : "bg-gray-100 text-gray-400"}`}>
                <Music weight="Filled" className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-800">Spotify</h2>
                <div className="mt-1">
                  {account ? <StatusBadge label="Connected" /> : <span className="badge badge-ghost badge-sm">Not connected</span>}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {account ? <SyncSpotifyButton /> : null}
              {!account ? (
                <a href="/api/spotify/connect" className="btn btn-sm bg-[#2A7A5D] hover:bg-[#23664E] text-white border-none rounded-full px-6">Connect Spotify</a>
              ) : (
                <form action={disconnectSpotifyAction}>
                  <button type="submit" className="btn btn-sm btn-outline rounded-full border-gray-200 hover:border-red-200 hover:text-red-600 px-5">Disconnect</button>
                </form>
              )}
            </div>
          </div>

          {account ? (
            <div className="grid sm:grid-cols-2 gap-4 mt-6">
              <div className="bg-[#F7F8FA] rounded-2xl p-4 border border-gray-100">
                <p className="text-xs text-gray-400 mb-1">Spotify user ID</p>
                <p className="text-sm font-medium text-gray-700 font-mono break-all">{account.spotifyUserId}</p>
              </div>
              <div className="bg-[#F7F8FA] rounded-2xl p-4 border border-gray-100">
                <p className="text-xs text-gray-400 mb-1">Auto-polling</p>
                <p className="text-sm font-medium text-gray-700">{account.reauthRequired ? "Reauth required" : "Active · Every 15s"}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500 mt-4">Connect Spotify to automatically scrobble your listening activity.</p>
          )}
        </section>

        <section className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <h2 className="font-semibold text-gray-800">Browser Extension</h2>
              <p className="text-sm text-gray-500 mt-1">Scrobble from supported music sites without third-party developer API keys.</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <a href="/downloads/scrobbl-extension.zip" download className="btn btn-sm bg-[#2A7A5D] hover:bg-[#23664E] text-white border-none rounded-full px-5">Download ZIP</a>
              <Link href="/dashboard/api-keys" className="btn btn-sm btn-outline rounded-full border-gray-200 px-5">Get API key</Link>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3 mt-5">
            <div className="bg-[#F7F8FA] rounded-2xl p-4 border border-gray-100">
              <div className="flex items-center justify-between mb-2"><p className="text-sm font-medium text-gray-800">YouTube Music</p><span className="text-[10px] font-semibold bg-[#93C4B1]/20 text-[#2A7A5D] px-2 py-0.5 rounded-full">Supported</span></div>
              <p className="text-xs text-gray-500">Track, artist, album, duration, artwork.</p>
            </div>
            <div className="bg-[#F7F8FA] rounded-2xl p-4 border border-gray-100">
              <div className="flex items-center justify-between mb-2"><p className="text-sm font-medium text-gray-800">SoundCloud</p><span className="text-[10px] font-semibold bg-[#93C4B1]/20 text-[#2A7A5D] px-2 py-0.5 rounded-full">Supported</span></div>
              <p className="text-xs text-gray-500">Metadata, playback progress, artwork.</p>
            </div>
            <div className="bg-[#F7F8FA] rounded-2xl p-4 border border-gray-100">
              <div className="flex items-center justify-between mb-2"><p className="text-sm font-medium text-gray-800">More coming</p><span className="text-[10px] font-semibold bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">Soon</span></div>
              <p className="text-xs text-gray-500">YouTube, Bandcamp, Audiomack, Deezer, Apple Music.</p>
            </div>
          </div>

          <div className="mt-4 text-xs text-gray-500 bg-[#F7F8FA] rounded-xl p-3 border border-gray-100">
            Install: unzip → <code className="font-mono bg-white px-1 rounded">chrome://extensions</code> → Developer mode → Load unpacked → add your Scrobbl API key in extension settings.
          </div>
        </section>

        <section className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-800">Recent Activity</h2>
            <Link href="/dashboard/playground" className="text-xs text-[#2A7A5D] font-medium hover:underline">Playground →</Link>
          </div>
          <div className="space-y-2">
            {recent.length === 0 ? (
              <p className="text-sm text-gray-400">No scrobbles yet.</p>
            ) : (
              recent.map((track) => (
                <div key={track.id} className="flex items-center justify-between gap-3 bg-[#F7F8FA] rounded-xl px-4 py-3 border border-gray-100">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{track.title}</p>
                    <p className="text-xs text-gray-400 truncate">{track.artist} · {track.source}</p>
                  </div>
                  <span className="text-xs text-gray-400 shrink-0">{relativeTime(track.playedAt)}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
