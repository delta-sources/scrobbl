import type { Metadata } from "next";
import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { nowPlaying, scrobbles, tracks, users } from "@/server/db/schema";
import {
  PublicUserProfile,
  type MediaGridItem,
  type ProfileTimeframe,
  type RankedTrackItem,
} from "@/components/profile/public-user-profile";
import { getLiveNowPlaying } from "@/server/spotify/now-playing";

function relativeTime(date: Date): string {
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

function periodStart(period: ProfileTimeframe): Date | null {
  const now = Date.now();
  if (period === "7d") return new Date(now - 7 * 86400000);
  if (period === "30d") return new Date(now - 30 * 86400000);
  return null;
}

async function topArtists(userId: string, period: ProfileTimeframe): Promise<MediaGridItem[]> {
  const start = periodStart(period);
  const conditions = [eq(scrobbles.userId, userId)];
  if (start) conditions.push(gte(scrobbles.playedAt, start));
  const rows = await db
    .select({
      name: tracks.albumArtist,
      plays: count(),
      imageUrl: sql<string | null>`max(${tracks.albumImageUrl})`,
    })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(and(...conditions))
    .groupBy(tracks.albumArtist)
    .orderBy(desc(count()))
    .limit(5);
  return rows.map((r, i) => ({
    rank: i + 1,
    name: r.name,
    plays: Number(r.plays),
    imageUrl: r.imageUrl,
  }));
}

async function topAlbums(userId: string, period: ProfileTimeframe): Promise<MediaGridItem[]> {
  const start = periodStart(period);
  const conditions = [eq(scrobbles.userId, userId)];
  if (start) conditions.push(gte(scrobbles.playedAt, start));
  const rows = await db
    .select({
      name: tracks.albumName,
      subtitle: tracks.albumArtist,
      plays: count(),
      imageUrl: sql<string | null>`max(${tracks.albumImageUrl})`,
    })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(and(...conditions))
    .groupBy(tracks.albumName, tracks.albumArtist)
    .orderBy(desc(count()))
    .limit(5);
  return rows.map((r, i) => ({
    rank: i + 1,
    name: r.name,
    subtitle: r.subtitle,
    plays: Number(r.plays),
    imageUrl: r.imageUrl,
  }));
}

async function topTracks(userId: string, period: ProfileTimeframe): Promise<RankedTrackItem[]> {
  const start = periodStart(period);
  const conditions = [eq(scrobbles.userId, userId)];
  if (start) conditions.push(gte(scrobbles.playedAt, start));
  const rows = await db
    .select({
      title: tracks.name,
      artist: tracks.albumArtist,
      plays: count(),
      imageUrl: sql<string | null>`max(${tracks.albumImageUrl})`,
    })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(and(...conditions))
    .groupBy(tracks.id, tracks.name, tracks.albumArtist)
    .orderBy(desc(count()))
    .limit(10);
  return rows.map((r, i) => ({
    rank: i + 1,
    title: r.title,
    artist: r.artist,
    plays: Number(r.plays),
    imageUrl: r.imageUrl,
  }));
}

async function loadProfileMeta(username: string) {
  const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1);
  if (!user) return null;

  if (!user.isPublic) {
    return {
      username: user.username,
      avatarUrl: user.avatarUrl,
      isPublic: false as const,
      lastTrack: null as null,
    };
  }

  const recent = await db
    .select({
      title: tracks.name,
      artist: tracks.albumArtist,
      imageUrl: tracks.albumImageUrl,
    })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(eq(scrobbles.userId, user.id))
    .orderBy(desc(scrobbles.playedAt))
    .limit(1);

  const [np] = await db.select().from(nowPlaying).where(eq(nowPlaying.userId, user.id)).limit(1);
  const nowPlayingActive = np && Date.now() - np.updatedAt.getTime() < 10 * 60 * 1000;
  const live = await getLiveNowPlaying(user.id);

  const lastTrack = live
    ? { title: live.title, artist: live.artist, imageUrl: live.imageUrl, isNowPlaying: true }
    : nowPlayingActive
      ? {
          title: np.track,
          artist: np.artist,
          imageUrl: recent[0]?.imageUrl ?? null,
          isNowPlaying: true,
        }
      : recent[0]
        ? {
            title: recent[0].title,
            artist: recent[0].artist,
            imageUrl: recent[0].imageUrl,
            isNowPlaying: false,
          }
        : null;

  return {
    username: user.username,
    avatarUrl: user.avatarUrl,
    isPublic: true as const,
    lastTrack,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const meta = await loadProfileMeta(username);

  if (!meta) {
    return {
      title: "User not found · Scrobbl",
      description: "This Scrobbl profile could not be found.",
    };
  }

  const title = `${meta.username} · Scrobbl`;
  let description = `View ${meta.username}'s listening history on Scrobbl.`;
  if (!meta.isPublic) {
    description = `${meta.username}'s Scrobbl profile is private.`;
  } else if (meta.lastTrack) {
    description = meta.lastTrack.isNowPlaying
      ? `Now playing: ${meta.lastTrack.title} — ${meta.lastTrack.artist}`
      : `Last played: ${meta.lastTrack.title} — ${meta.lastTrack.artist}`;
  }

  const image = meta.lastTrack?.imageUrl || meta.avatarUrl || undefined;
  const ogImages = image
    ? [{ url: image, width: 512, height: 512, alt: meta.username }]
    : undefined;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
      siteName: "Scrobbl",
      images: ogImages,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1);
  if (!user) notFound();

  if (!user.isPublic) {
    return (
      <PublicUserProfile
        profile={{
          username: user.username,
          avatarUrl: user.avatarUrl,
          joinedDate: "",
          isPublic: false,
          stats: { scrobbles: 0, artists: 0, tracks: 0 },
          weeklyBars: [],
          recentTracks: [],
          topArtists: { "7d": [], "30d": [], all: [] },
          topAlbums: { "7d": [], "30d": [], all: [] },
          topTracks: { "7d": [], "30d": [], all: [] },
        }}
      />
    );
  }

  const [scrobbleCount] = await db
    .select({ value: count() })
    .from(scrobbles)
    .where(eq(scrobbles.userId, user.id));
  const [artistCount] = await db
    .select({ value: count(sql<number>`distinct ${tracks.albumArtist}`) })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(eq(scrobbles.userId, user.id));
  const [trackCount] = await db
    .select({ value: count(sql<number>`distinct ${tracks.id}`) })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(eq(scrobbles.userId, user.id));

  const recent = await db
    .select({
      id: scrobbles.id,
      title: tracks.name,
      artist: tracks.albumArtist,
      album: tracks.albumName,
      imageUrl: tracks.albumImageUrl,
      playedAt: scrobbles.playedAt,
    })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(eq(scrobbles.userId, user.id))
    .orderBy(desc(scrobbles.playedAt))
    .limit(10);

  const [np] = await db.select().from(nowPlaying).where(eq(nowPlaying.userId, user.id)).limit(1);
  const nowPlayingActive = np && Date.now() - np.updatedAt.getTime() < 10 * 60 * 1000;
  const live = await getLiveNowPlaying(user.id);
  const lastTrack = live
    ? { title: live.title, artist: live.artist, imageUrl: live.imageUrl, isNowPlaying: true }
    : nowPlayingActive
      ? {
          title: np.track,
          artist: np.artist,
          imageUrl: recent[0]?.imageUrl ?? null,
          isNowPlaying: true,
        }
      : recent[0]
        ? {
            title: recent[0].title,
            artist: recent[0].artist,
            imageUrl: recent[0].imageUrl,
            isNowPlaying: false,
          }
        : null;

  const weekStart = new Date(Date.now() - 7 * 86400000);
  const weekRows = await db
    .select({
      day: sql<string>`to_char(date_trunc('day', ${scrobbles.playedAt}), 'Dy')`,
      count: count(),
    })
    .from(scrobbles)
    .where(and(eq(scrobbles.userId, user.id), gte(scrobbles.playedAt, weekStart)))
    .groupBy(sql`date_trunc('day', ${scrobbles.playedAt})`)
    .orderBy(sql`date_trunc('day', ${scrobbles.playedAt})`);

  const dayMap = new Map(weekRows.map((r) => [r.day.trim(), Number(r.count)]));
  const weeklyBars: { day: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    weeklyBars.push({ day: label.slice(0, 3), count: dayMap.get(label.slice(0, 3)) ?? 0 });
  }

  const [a7, a30, aAll, al7, al30, alAll, t7, t30, tAll] = await Promise.all([
    topArtists(user.id, "7d"),
    topArtists(user.id, "30d"),
    topArtists(user.id, "all"),
    topAlbums(user.id, "7d"),
    topAlbums(user.id, "30d"),
    topAlbums(user.id, "all"),
    topTracks(user.id, "7d"),
    topTracks(user.id, "30d"),
    topTracks(user.id, "all"),
  ]);

  return (
    <PublicUserProfile
      profile={{
        username: user.username,
        avatarUrl: user.avatarUrl,
        joinedDate: user.createdAt.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        isPublic: true,
        stats: {
          scrobbles: Number(scrobbleCount?.value ?? 0),
          artists: Number(artistCount?.value ?? 0),
          tracks: Number(trackCount?.value ?? 0),
        },
        lastTrack,
        weeklyBars,
        recentTracks: recent.map((r) => ({
          id: r.id,
          title: r.title,
          artist: r.artist,
          album: r.album,
          imageUrl: r.imageUrl,
          playedAt: relativeTime(r.playedAt),
        })),
        topArtists: { "7d": a7, "30d": a30, all: aAll },
        topAlbums: { "7d": al7, "30d": al30, all: alAll },
        topTracks: { "7d": t7, "30d": t30, all: tAll },
      }}
    />
  );
}
