"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle, ArrowUpRight, Key, Music, Play, Plus, Refresh, Search } from "reicon-react";
import { syncSpotifyAction } from "@/server/actions/spotify";
import { UserAvatar } from "@/components/ui/user-avatar";

export type ActivityRange = "12m" | "7d";
export type LeaderboardRange = "today" | "week" | "all";

export interface ActivityPoint {
  label: string;
  scrobbles: number;
}

export interface ScrobbleTrack {
  id: string;
  title: string;
  artist: string;
  imageUrl?: string | null;
  playedAt: string;
}

export interface RankedItem {
  rank: number;
  name: string;
  subtitle?: string;
  imageUrl?: string | null;
  plays: number;
}

interface OverviewDashboardProps {
  username: string;
  avatarUrl: string | null;
  totalScrobbles: number;
  todayScrobbles: number;
  weeklyScrobbles: number;
  activeApiKeys: number;
  spotifyConnected: boolean;
  lastSyncedAt: string;
  monthlyActivity: ActivityPoint[];
  dailyActivity: ActivityPoint[];
  recentScrobbles: ScrobbleTrack[];
  topTracks: Record<LeaderboardRange, RankedItem[]>;
  topArtists: Record<LeaderboardRange, RankedItem[]>;
}

export function OverviewDashboard(props: OverviewDashboardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activityRange, setActivityRange] = useState<ActivityRange>("12m");
  const [leaderboardRange, setLeaderboardRange] = useState<LeaderboardRange>("all");
  const [syncText, setSyncText] = useState(props.lastSyncedAt);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [isSyncing, startSync] = useTransition();

  const activeBars = activityRange === "12m" ? props.monthlyActivity : props.dailyActivity;
  const maxScrobbles = Math.max(...activeBars.map((b) => b.scrobbles), 1);
  const query = searchQuery.trim().toLowerCase();

  const filteredRecent = useMemo(
    () =>
      props.recentScrobbles.filter(
        (t) => !query || t.title.toLowerCase().includes(query) || t.artist.toLowerCase().includes(query),
      ),
    [props.recentScrobbles, query],
  );

  const filteredTracks = useMemo(
    () =>
      props.topTracks[leaderboardRange].filter(
        (t) => !query || t.name.toLowerCase().includes(query) || (t.subtitle && t.subtitle.toLowerCase().includes(query)),
      ),
    [props.topTracks, leaderboardRange, query],
  );

  const filteredArtists = useMemo(
    () => props.topArtists[leaderboardRange].filter((a) => !query || a.name.toLowerCase().includes(query)),
    [props.topArtists, leaderboardRange, query],
  );

  function handleManualSync() {
    startSync(async () => {
      const result = await syncSpotifyAction();
      if (result.ok) setSyncText(`Synced ${result.syncedAt}`);
    });
  }

  return (
    <div className="h-full flex flex-col min-h-0 gap-4">
      <header className="flex items-center justify-between gap-4 shrink-0">
        <div className="relative w-full max-w-xs">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter tracks or artists..."
            className="w-full bg-white text-xs text-gray-800 placeholder-gray-400 pl-4 pr-9 py-2.5 rounded-full border border-gray-100 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#2A7A5D]/30"
          />
          <Search weight="Filled" className="w-3.5 h-3.5 text-gray-400 absolute right-3.5 top-3" />
        </div>

        <div className="relative flex items-center gap-2 bg-[#2A7A5D] text-white px-2.5 py-1.5 rounded-full shadow-sm">
          <button
            type="button"
            onClick={() => setQuickMenuOpen((prev) => !prev)}
            className="border border-dashed border-white/60 hover:bg-white/10 text-xs font-medium px-3 py-1 rounded-full flex items-center gap-1.5 transition"
          >
            <Plus weight="Filled" className="w-3.5 h-3.5" />
            Quick Action
          </button>

          <Link href="/dashboard/settings" title={`Signed in as ${props.username}`} className="rounded-full">
            <UserAvatar avatarUrl={props.avatarUrl} username={props.username} size="sm" className="bg-white text-[#2A7A5D] border-0" />
          </Link>

          {quickMenuOpen ? (
            <div
              onMouseLeave={() => setQuickMenuOpen(false)}
              className="absolute right-0 top-11 w-48 bg-white text-gray-700 rounded-2xl shadow-lg border border-gray-100 py-1.5 text-xs z-20"
            >
              <button
                type="button"
                onClick={() => {
                  setQuickMenuOpen(false);
                  handleManualSync();
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-gray-50 flex items-center gap-2 font-medium"
              >
                <Refresh weight="Filled" className="w-3.5 h-3.5 text-[#2A7A5D]" />
                Sync Spotify Now
              </button>
              <Link href="/dashboard/api-keys" className="px-3.5 py-2 hover:bg-gray-50 flex items-center gap-2 font-medium">
                <Key weight="Filled" className="w-3.5 h-3.5 text-[#2A7A5D]" />
                Create API Key
              </Link>
              <Link href="/dashboard/playground" className="px-3.5 py-2 hover:bg-gray-50 flex items-center gap-2 font-medium">
                <Play weight="Filled" className="w-3.5 h-3.5 text-[#2A7A5D]" />
                Test in Playground
              </Link>
            </div>
          ) : null}
        </div>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 flex flex-col min-h-0 gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 shrink-0">
            <div className="bg-white rounded-[20px] p-4 border border-gray-100 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium text-gray-400">Total Scrobbles</p>
                <p className="text-2xl font-bold text-gray-900 mt-0.5">{props.totalScrobbles.toLocaleString()}</p>
              </div>
              <span className="bg-[#93C4B1]/25 text-[#2A7A5D] text-[11px] font-semibold px-2.5 py-1 rounded-full">
                +{props.weeklyScrobbles.toLocaleString()} this wk
              </span>
            </div>

            <div className="bg-white rounded-[20px] p-4 border border-gray-100 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium text-gray-400">Spotify Connection</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <CheckCircle weight="Filled" className={`w-4 h-4 ${props.spotifyConnected ? "text-[#2A7A5D]" : "text-gray-300"}`} />
                  <span className="text-sm font-semibold text-gray-800">{props.spotifyConnected ? "Connected" : "Disconnected"}</span>
                </div>
                <p className="text-[11px] text-gray-400 mt-1">{syncText}</p>
              </div>
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isSyncing}
                className="btn btn-ghost btn-sm btn-circle text-[#2A7A5D]"
                aria-label="Sync Spotify"
              >
                <Refresh weight="Filled" className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
              </button>
            </div>

            <Link href="/dashboard/api-keys" className="bg-white rounded-[20px] p-4 border border-gray-100 shadow-sm flex items-center justify-between hover:border-[#93C4B1] transition">
              <div>
                <p className="text-[11px] font-medium text-gray-400">Active API Keys</p>
                <p className="text-2xl font-bold text-gray-900 mt-0.5">{props.activeApiKeys}</p>
                <p className="text-[11px] text-gray-400 mt-1">Manage keys</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-[#2A7A5D]/10 text-[#2A7A5D] flex items-center justify-center">
                <Key weight="Filled" className="w-4 h-4" />
              </div>
            </Link>
          </div>

          <section className="bg-white rounded-[22px] p-5 border border-gray-100 shadow-sm shrink-0">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="text-sm font-semibold text-gray-800">Listening Activity</h2>
                <p className="text-[11px] text-gray-400">{props.todayScrobbles.toLocaleString()} scrobbles logged today</p>
              </div>
              <div className="bg-[#F2F4F7] p-0.5 rounded-full flex text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => setActivityRange("12m")}
                  className={`px-3 py-1 rounded-full transition ${activityRange === "12m" ? "bg-[#2A7A5D] text-white shadow-sm" : "text-gray-500 hover:text-gray-800"}`}
                >
                  12 Months
                </button>
                <button
                  type="button"
                  onClick={() => setActivityRange("7d")}
                  className={`px-3 py-1 rounded-full transition ${activityRange === "7d" ? "bg-[#2A7A5D] text-white shadow-sm" : "text-gray-500 hover:text-gray-800"}`}
                >
                  7 Days
                </button>
              </div>
            </div>

            <div className="h-28 pt-5 flex items-end gap-2 sm:gap-3">
              {activeBars.map((bar) => {
                const heightPct = bar.scrobbles === 0 ? 6 : Math.max((bar.scrobbles / maxScrobbles) * 100, 14);
                return (
                  <div key={`${activityRange}-${bar.label}`} className="flex-1 h-full flex flex-col items-center justify-end group relative">
                    <span className="opacity-0 group-hover:opacity-100 transition pointer-events-none absolute -top-5 bg-gray-900 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded z-10 whitespace-nowrap">
                      {bar.scrobbles}
                    </span>
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        className={`w-full max-w-[18px] rounded-t-md transition-all duration-300 ${bar.scrobbles > 0 ? "bg-[#93C4B1] group-hover:bg-[#2A7A5D]" : "bg-[#F1F3F5]"}`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-gray-400 mt-1.5 leading-none">{bar.label}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="bg-white rounded-[22px] p-5 border border-gray-100 shadow-sm flex-1 min-h-0 flex flex-col">
            <div className="flex items-center justify-between mb-3 shrink-0">
              <h2 className="text-sm font-semibold text-gray-800">Recent Scrobbles</h2>
              <Link href="/dashboard/playground" className="text-[11px] text-[#2A7A5D] font-medium hover:underline flex items-center gap-1">
                Playground <ArrowUpRight weight="Filled" className="w-3 h-3" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 flex-1 min-h-0 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {filteredRecent.length === 0 ? (
                <p className="text-xs text-gray-400 py-2">No matching tracks found.</p>
              ) : (
                filteredRecent.map((track) => (
                  <div key={track.id} className="flex items-center justify-between gap-3 py-1.5 border-b border-gray-50 last:border-0 sm:[&:nth-last-child(2)]:border-0">
                    <div className="flex items-center gap-3 min-w-0">
                      {track.imageUrl ? (
                        <img src={track.imageUrl} alt="" className="w-8 h-8 rounded-lg object-cover shrink-0" />
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-[#F1F3F5] text-[#2A7A5D] flex items-center justify-center shrink-0">
                          <Music weight="Filled" className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-gray-800 truncate">{track.title}</p>
                        <p className="text-[11px] text-gray-400 truncate">{track.artist}</p>
                      </div>
                    </div>
                    <span className="text-[11px] text-gray-400 shrink-0">{track.playedAt}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        <div className="lg:col-span-4 flex flex-col min-h-0">
          <section className="bg-white rounded-[22px] p-5 border border-gray-100 shadow-sm flex flex-col min-h-0 flex-1">
            <div className="flex items-center justify-between mb-4 shrink-0">
              <h2 className="text-sm font-semibold text-gray-800">Leaderboard</h2>
              <div className="flex bg-[#F1F3F5] rounded-full p-1 text-[10px] font-medium">
                {(["today", "week", "all"] as LeaderboardRange[]).map((range) => (
                  <button
                    key={range}
                    type="button"
                    onClick={() => setLeaderboardRange(range)}
                    className={`px-2.5 py-1 rounded-full capitalize transition ${leaderboardRange === range ? "bg-[#2A7A5D] text-white shadow-sm" : "text-gray-500 hover:text-gray-800"}`}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto space-y-5 pr-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <div>
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Top Tracks</p>
                <div className="space-y-2">
                  {filteredTracks.slice(0, 5).map((track) => (
                    <div key={`track-${track.rank}-${track.name}`} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-[#F1F3F5] text-gray-500 text-[10px] font-bold flex items-center justify-center shrink-0">
                          {track.rank}
                        </span>
                        {track.imageUrl ? <img src={track.imageUrl} alt="" className="w-7 h-7 rounded-md object-cover shrink-0" /> : null}
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-gray-800 truncate">{track.name}</p>
                          {track.subtitle ? <p className="text-[10px] text-gray-400 truncate">{track.subtitle}</p> : null}
                        </div>
                      </div>
                      <span className="text-[10px] text-gray-400 shrink-0">{track.plays} plays</span>
                    </div>
                  ))}
                  {filteredTracks.length === 0 ? <p className="text-xs text-gray-400">No tracks found.</p> : null}
                </div>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Top Artists</p>
                <div className="space-y-2">
                  {filteredArtists.slice(0, 5).map((artist) => (
                    <div key={`artist-${artist.rank}-${artist.name}`} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-[#F1F3F5] text-gray-500 text-[10px] font-bold flex items-center justify-center shrink-0">
                          {artist.rank}
                        </span>
                        {artist.imageUrl ? <img src={artist.imageUrl} alt="" className="w-7 h-7 rounded-md object-cover shrink-0" /> : null}
                        <p className="text-xs font-medium text-gray-800 truncate">{artist.name}</p>
                      </div>
                      <span className="text-[10px] text-gray-400 shrink-0">{artist.plays} plays</span>
                    </div>
                  ))}
                  {filteredArtists.length === 0 ? <p className="text-xs text-gray-400">No artists found.</p> : null}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
