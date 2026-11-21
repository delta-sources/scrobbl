"use client";

import { useState } from "react";
import Link from "next/link";
import { ChartBar, Check, Copy, Lock, Music, Play } from "reicon-react";
import { ScrobblLogo } from "@/components/ui/scrobbl-logo";

export type ProfileTimeframe = "7d" | "30d" | "all";

export interface PublicScrobble {
  id: string;
  title: string;
  artist: string;
  album?: string;
  imageUrl?: string | null;
  playedAt: string;
}

export interface MediaGridItem {
  rank: number;
  name: string;
  subtitle?: string;
  plays: number;
  imageUrl?: string | null;
}

export interface RankedTrackItem {
  rank: number;
  title: string;
  artist: string;
  plays: number;
  imageUrl?: string | null;
}

export interface PublicProfileData {
  username: string;
  avatarUrl?: string | null;
  joinedDate: string;
  isPublic: boolean;
  stats: { scrobbles: number; artists: number; tracks: number };
  lastTrack?: { title: string; artist: string; imageUrl?: string | null; isNowPlaying?: boolean } | null;
  weeklyBars: { day: string; count: number }[];
  recentTracks: PublicScrobble[];
  topArtists: Record<ProfileTimeframe, MediaGridItem[]>;
  topAlbums: Record<ProfileTimeframe, MediaGridItem[]>;
  topTracks: Record<ProfileTimeframe, RankedTrackItem[]>;
}

function BentoMediaGrid({ items, fallbackType }: { items: MediaGridItem[]; fallbackType: "artist" | "album" }) {
  const featured = items[0];
  const secondary = items.slice(1, 5);
  if (!featured) return <div className="bg-[#F7F8FA] rounded-2xl p-8 text-center text-xs text-slate-400">No {fallbackType} data for this timeframe yet.</div>;

  const tile = (item: MediaGridItem, large: boolean) => (
    <div key={`${item.rank}-${item.name}`} className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2A7A5D] to-[#1D5742] ${large ? "aspect-square h-full w-full" : "aspect-square"}`}>
      {item.imageUrl ? (
        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-white/20">
          {fallbackType === "artist" ? <span className={large ? "text-6xl font-bold" : "text-3xl font-bold"}>{item.name.slice(0, 1).toUpperCase()}</span> : <Music weight="Filled" className={large ? "w-16 h-16" : "w-9 h-9"} />}
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
      <span className="absolute top-2.5 left-2.5 bg-black/45 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">#{item.rank}</span>
      <div className="absolute bottom-3 left-3 right-3 text-white">
        <p className={`font-bold truncate leading-tight ${large ? "text-base" : "text-xs"}`}>{item.name}</p>
        {item.subtitle ? <p className="text-[11px] text-white/75 truncate mt-0.5">{item.subtitle}</p> : null}
        <p className="text-[11px] text-[#93C4B1] font-medium mt-0.5">{item.plays} {item.plays === 1 ? "play" : "plays"}</p>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
      <div className="md:col-span-5">{tile(featured, true)}</div>
      <div className="md:col-span-7 grid grid-cols-2 gap-3">{secondary.map((item) => tile(item, false))}</div>
    </div>
  );
}

export function PublicUserProfile({ profile }: { profile: PublicProfileData }) {
  const [artistRange, setArtistRange] = useState<ProfileTimeframe>("7d");
  const [albumRange, setAlbumRange] = useState<ProfileTimeframe>("7d");
  const [trackRange, setTrackRange] = useState<ProfileTimeframe>("7d");
  const [copiedLink, setCopiedLink] = useState(false);

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    try { await navigator.clipboard.writeText(window.location.href); } catch {
      const el = document.createElement("textarea"); el.value = window.location.href; el.style.position = "fixed"; el.style.opacity = "0";
      document.body.appendChild(el); el.select(); document.execCommand("copy"); document.body.removeChild(el);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  if (!profile.isPublic) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#93C4B1]/25 text-[#2A7A5D] flex items-center justify-center mb-4"><Lock weight="Filled" className="w-5 h-5" /></div>
        <h1 className="text-lg font-bold text-slate-900">@{profile.username} is private</h1>
        <p className="text-xs text-slate-500 mt-1 max-w-xs">This user has chosen to keep their listening history private.</p>
        <Link href="/" className="mt-5 bg-[#2A7A5D] text-white text-xs font-semibold px-5 py-2.5 rounded-full">Back to Scrobbl</Link>
      </div>
    );
  }

  const activeTopTracks = profile.topTracks[trackRange] ?? [];
  const maxTrackPlays = Math.max(...activeTopTracks.map((t) => t.plays), 1);
  const maxWeeklyBar = Math.max(...profile.weeklyBars.map((b) => b.count), 1);
  const weeklyTotal = profile.weeklyBars.reduce((sum, b) => sum + b.count, 0);

  const rangePills = (value: ProfileTimeframe, onChange: (v: ProfileTimeframe) => void) => (
    <div className="bg-[#F2F4F7] p-0.5 rounded-full flex text-[11px] font-medium">
      {([{ id: "7d", label: "7 days" }, { id: "30d", label: "30 days" }, { id: "all", label: "All time" }] as const).map((tab) => (
        <button key={tab.id} type="button" onClick={() => onChange(tab.id)} className={`px-3 py-1 rounded-full transition cursor-pointer ${value === tab.id ? "bg-[#2A7A5D] text-white" : "text-slate-500 hover:text-slate-800"}`}>{tab.label}</button>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900 pb-16">
      <header className="bg-[#2A7A5D] text-white rounded-b-[36px] shadow-lg shadow-[#2A7A5D]/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-9">
          <div className="flex items-center justify-between mb-8">
            <Link href="/" className="flex items-center gap-2.5"><ScrobblLogo size={30} className="bg-white/15" /><span className="font-bold text-sm tracking-tight">Scrobbl</span></Link>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => void handleShare()} className="bg-white/15 hover:bg-white/25 text-white text-xs font-semibold px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5 transition cursor-pointer">
                {copiedLink ? <Check weight="Filled" className="w-3.5 h-3.5" /> : <Copy weight="Filled" className="w-3.5 h-3.5" />}
                {copiedLink ? "Link copied" : "Share profile"}
              </button>
              <Link href="/dashboard" className="bg-white text-[#2A7A5D] text-xs font-semibold px-4 py-1.5 rounded-full hover:bg-slate-50 transition">Dashboard</Link>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white/15 ring-4 ring-white/15 overflow-hidden flex items-center justify-center shrink-0">
                {profile.avatarUrl ? <img src={profile.avatarUrl} alt={profile.username} className="w-full h-full object-cover" /> : <span className="text-2xl sm:text-3xl font-bold uppercase text-white">{profile.username.slice(0, 2)}</span>}
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{profile.username}</h1>
                  <span className="bg-white/15 text-[#CBE3D8] text-[11px] font-semibold px-2.5 py-0.5 rounded-full">Public</span>
                </div>
                <p className="text-xs text-white/70 mt-1">Scrobbling since {profile.joinedDate}</p>
                <div className="flex items-center gap-6 mt-3.5">
                  <div><p className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">Scrobbles</p><p className="text-lg font-bold leading-tight">{profile.stats.scrobbles.toLocaleString()}</p></div>
                  <div><p className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">Artists</p><p className="text-lg font-bold leading-tight">{profile.stats.artists.toLocaleString()}</p></div>
                  <div><p className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">Tracks</p><p className="text-lg font-bold leading-tight">{profile.stats.tracks.toLocaleString()}</p></div>
                </div>
              </div>
            </div>

            {profile.lastTrack ? (
              <div className="bg-white/10 backdrop-blur-md ring-1 ring-white/15 rounded-2xl p-3.5 flex items-center gap-3 md:min-w-[280px]">
                {profile.lastTrack.imageUrl ? (
                  <img src={profile.lastTrack.imageUrl} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    {profile.lastTrack.isNowPlaying ? <Play weight="Filled" className="w-5 h-5 text-[#CBE3D8]" /> : <Music weight="Filled" className="w-5 h-5 text-[#CBE3D8]" />}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] uppercase tracking-wider text-[#93C4B1] font-semibold">{profile.lastTrack.isNowPlaying ? "● Scrobbling now" : "Last track"}</p>
                  <p className="text-sm font-bold truncate">{profile.lastTrack.title}</p>
                  <p className="text-xs text-white/70 truncate">{profile.lastTrack.artist}</p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 mt-6 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-8 bg-white rounded-[24px] p-6 ring-1 ring-slate-200/75 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-sm font-semibold text-slate-800">Recent Tracks</h2>
              <span className="text-[11px] text-slate-400">Latest activity</span>
            </div>
            <div className="space-y-0.5">
              {profile.recentTracks.length === 0 ? <p className="text-sm text-slate-400 py-6 text-center">No scrobbles yet.</p> : profile.recentTracks.map((track) => (
                <div key={track.id} className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 last:border-0">
                  <div className="flex items-center gap-3 min-w-0">
                    {track.imageUrl ? <img src={track.imageUrl} alt="" className="w-10 h-10 rounded-xl object-cover shrink-0" /> : <div className="w-10 h-10 rounded-xl bg-[#EAF3EE] flex items-center justify-center shrink-0"><Music weight="Filled" className="w-4 h-4 text-[#2A7A5D]" /></div>}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate leading-tight">{track.title}</p>
                      <p className="text-xs text-slate-500 truncate">{track.artist}</p>
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">{track.playedAt}</span>
                </div>
              ))}
            </div>
          </section>

          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-[24px] p-5 ring-1 ring-slate-200/75 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-800 mb-4 flex items-center gap-2"><ChartBar weight="Filled" className="w-4 h-4 text-[#2A7A5D]" />Listening Reports</h3>
              <div className="bg-[#F7F8FA] rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div><p className="text-xs font-semibold text-slate-700">Last 7 days</p><p className="text-[11px] text-slate-400">Daily scrobble pulse</p></div>
                  <span className="text-xs font-bold text-[#2A7A5D]">{weeklyTotal} plays</span>
                </div>
                <div className="h-20 flex items-end justify-between gap-1.5">
                  {profile.weeklyBars.map((bar) => {
                    const pct = bar.count === 0 ? 8 : Math.max((bar.count / maxWeeklyBar) * 100, 16);
                    return (
                      <div key={bar.day} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                        <div className={`w-full max-w-[14px] rounded-t-sm ${bar.count > 0 ? "bg-[#2A7A5D]" : "bg-slate-200"}`} style={{ height: `${pct}%` }} />
                        <span className="text-[9px] text-slate-400">{bar.day}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <button type="button" onClick={() => void handleShare()} className="mt-4 w-full bg-[#F7F8FA] hover:bg-[#EDF1F5] text-slate-700 text-xs font-semibold py-2.5 rounded-full flex items-center justify-center gap-2 transition cursor-pointer">
                {copiedLink ? <Check weight="Filled" className="w-3.5 h-3.5 text-[#2A7A5D]" /> : <Copy weight="Filled" className="w-3.5 h-3.5 text-slate-500" />}
                {copiedLink ? "Copied!" : "Copy Profile URL"}
              </button>
            </div>
          </aside>
        </div>

        <section className="bg-white rounded-[24px] p-6 ring-1 ring-slate-200/75 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <h2 className="text-sm font-semibold text-slate-800">Top Artists</h2>
            {rangePills(artistRange, setArtistRange)}
          </div>
          <BentoMediaGrid items={profile.topArtists[artistRange] ?? []} fallbackType="artist" />
        </section>

        <section className="bg-white rounded-[24px] p-6 ring-1 ring-slate-200/75 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <h2 className="text-sm font-semibold text-slate-800">Top Albums</h2>
            {rangePills(albumRange, setAlbumRange)}
          </div>
          <BentoMediaGrid items={profile.topAlbums[albumRange] ?? []} fallbackType="album" />
        </section>

        <section className="bg-white rounded-[24px] p-6 ring-1 ring-slate-200/75 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <h2 className="text-sm font-semibold text-slate-800">Top Tracks</h2>
            {rangePills(trackRange, setTrackRange)}
          </div>
          <div className="space-y-2">
            {activeTopTracks.length === 0 ? <p className="text-sm text-slate-400 py-6 text-center">No track data for this timeframe yet.</p> : activeTopTracks.map((track) => {
              const barPct = Math.max((track.plays / maxTrackPlays) * 100, 12);
              return (
                <div key={`${track.rank}-${track.title}-${track.artist}`} className="grid grid-cols-12 items-center gap-3 text-xs py-1">
                  <div className="col-span-12 sm:col-span-5 flex items-center gap-3 min-w-0">
                    <span className="text-slate-400 font-bold w-4 text-right shrink-0">{track.rank}</span>
                    {track.imageUrl ? <img src={track.imageUrl} alt="" className="w-9 h-9 rounded-lg object-cover shrink-0" /> : <div className="w-9 h-9 rounded-lg bg-[#EAF3EE] flex items-center justify-center shrink-0"><Music weight="Filled" className="w-3.5 h-3.5 text-[#2A7A5D]" /></div>}
                    <div className="min-w-0"><p className="font-semibold text-slate-800 truncate leading-tight">{track.title}</p><p className="text-[11px] text-slate-500 truncate">{track.artist}</p></div>
                  </div>
                  <div className="col-span-12 sm:col-span-7 flex items-center h-7 bg-[#F7F8FA] rounded-lg overflow-hidden">
                    <div className="h-full bg-[#93C4B1]/35 rounded-lg flex items-center px-3" style={{ width: `${barPct}%` }}>
                      <span className="text-[11px] font-semibold text-[#2A7A5D] whitespace-nowrap">{track.plays} {track.plays === 1 ? "scrobble" : "scrobbles"}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
