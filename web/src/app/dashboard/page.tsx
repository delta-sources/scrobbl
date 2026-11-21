import { and, count, desc, eq, gte, isNull, sql } from "drizzle-orm";
import { getCurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { apiKeys, scrobbles, spotifyAccounts, tracks } from "@/server/db/schema";
import { OverviewDashboard, type ActivityPoint, type LeaderboardRange, type RankedItem, type ScrobbleTrack } from "@/components/dashboard/overview-dashboard";

function relativeTime(date: Date): string {
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

async function getTopTracks(userId: string, since?: Date): Promise<RankedItem[]> {
  const where = since ? and(eq(scrobbles.userId, userId), gte(scrobbles.playedAt, since)) : eq(scrobbles.userId, userId);
  const rows = await db
    .select({ name: tracks.name, artist: tracks.albumArtist, value: count(), imageUrl: sql<string | null>`max(${tracks.albumImageUrl})` })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(where)
    .groupBy(tracks.id, tracks.name, tracks.albumArtist)
    .orderBy(desc(count()))
    .limit(5);
  return rows.map((r, i) => ({ rank: i + 1, name: r.name, subtitle: r.artist, plays: Number(r.value), imageUrl: r.imageUrl }));
}

async function getTopArtists(userId: string, since?: Date): Promise<RankedItem[]> {
  const where = since ? and(eq(scrobbles.userId, userId), gte(scrobbles.playedAt, since)) : eq(scrobbles.userId, userId);
  const rows = await db
    .select({ name: tracks.albumArtist, value: count(), imageUrl: sql<string | null>`max(${tracks.albumImageUrl})` })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(where)
    .groupBy(tracks.albumArtist)
    .orderBy(desc(count()))
    .limit(5);
  return rows.map((r, i) => ({ rank: i + 1, name: r.name, plays: Number(r.value), imageUrl: r.imageUrl }));
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const weekStart = new Date(now);
  weekStart.setDate(weekStart.getDate() - 7);

  const [spotify] = await db.select().from(spotifyAccounts).where(eq(spotifyAccounts.userId, user.id)).limit(1);
  const [keyCount] = await db
    .select({ value: count() })
    .from(apiKeys)
    .where(and(eq(apiKeys.userId, user.id), isNull(apiKeys.revokedAt)));
  const [total] = await db.select({ value: count() }).from(scrobbles).where(eq(scrobbles.userId, user.id));
  const [todayCount] = await db
    .select({ value: count() })
    .from(scrobbles)
    .where(and(eq(scrobbles.userId, user.id), gte(scrobbles.playedAt, todayStart)));
  const [weekCount] = await db
    .select({ value: count() })
    .from(scrobbles)
    .where(and(eq(scrobbles.userId, user.id), gte(scrobbles.playedAt, weekStart)));

  const monthlyRows = await db
    .select({
      month: sql<string>`to_char(date_trunc('month', ${scrobbles.playedAt}), 'Mon')`,
      yearMonth: sql<string>`to_char(date_trunc('month', ${scrobbles.playedAt}), 'YYYY-MM')`,
      value: count(),
    })
    .from(scrobbles)
    .where(and(eq(scrobbles.userId, user.id), gte(scrobbles.playedAt, new Date(now.getFullYear(), now.getMonth() - 11, 1))))
    .groupBy(sql`date_trunc('month', ${scrobbles.playedAt})`)
    .orderBy(sql`date_trunc('month', ${scrobbles.playedAt})`);

  const monthMap = new Map(monthlyRows.map((r) => [r.yearMonth, { label: r.month, value: Number(r.value) }]));
  const monthlyActivity: ActivityPoint[] = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const found = monthMap.get(key);
    return { label: found?.label ?? d.toLocaleString("en-US", { month: "short" }), scrobbles: found?.value ?? 0 };
  });

  const dailyRows = await db
    .select({
      day: sql<string>`to_char(date_trunc('day', ${scrobbles.playedAt}), 'YYYY-MM-DD')`,
      label: sql<string>`to_char(date_trunc('day', ${scrobbles.playedAt}), 'Dy')`,
      value: count(),
    })
    .from(scrobbles)
    .where(and(eq(scrobbles.userId, user.id), gte(scrobbles.playedAt, new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6))))
    .groupBy(sql`date_trunc('day', ${scrobbles.playedAt})`)
    .orderBy(sql`date_trunc('day', ${scrobbles.playedAt})`);
  const dailyMap = new Map(dailyRows.map((r) => [r.day, { label: r.label, value: Number(r.value) }]));
  const dailyActivity: ActivityPoint[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i);
    const key = d.toISOString().slice(0, 10);
    const found = dailyMap.get(key);
    return { label: found?.label ?? d.toLocaleString("en-US", { weekday: "short" }), scrobbles: found?.value ?? 0 };
  });

  const recentRows = await db
    .select({
      id: scrobbles.id,
      title: tracks.name,
      artist: tracks.albumArtist,
      imageUrl: tracks.albumImageUrl,
      playedAt: scrobbles.playedAt,
    })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(eq(scrobbles.userId, user.id))
    .orderBy(desc(scrobbles.playedAt))
    .limit(8);
  const recentScrobblesList: ScrobbleTrack[] = recentRows.map((r) => ({
    id: r.id,
    title: r.title,
    artist: r.artist,
    imageUrl: r.imageUrl,
    playedAt: relativeTime(r.playedAt),
  }));

  const [topTracksToday, topTracksWeek, topTracksAll] = await Promise.all([
    getTopTracks(user.id, todayStart),
    getTopTracks(user.id, weekStart),
    getTopTracks(user.id),
  ]);
  const [topArtistsToday, topArtistsWeek, topArtistsAll] = await Promise.all([
    getTopArtists(user.id, todayStart),
    getTopArtists(user.id, weekStart),
    getTopArtists(user.id),
  ]);

  const topTracks: Record<LeaderboardRange, RankedItem[]> = { today: topTracksToday, week: topTracksWeek, all: topTracksAll };
  const topArtists: Record<LeaderboardRange, RankedItem[]> = { today: topArtistsToday, week: topArtistsWeek, all: topArtistsAll };

  return (
    <OverviewDashboard
      username={user.username}
      avatarUrl={user.avatarUrl}
      totalScrobbles={Number(total?.value ?? 0)}
      todayScrobbles={Number(todayCount?.value ?? 0)}
      weeklyScrobbles={Number(weekCount?.value ?? 0)}
      activeApiKeys={Number(keyCount?.value ?? 0)}
      spotifyConnected={Boolean(spotify)}
      lastSyncedAt={spotify ? "Auto-polling active" : "Spotify not connected"}
      monthlyActivity={monthlyActivity}
      dailyActivity={dailyActivity}
      recentScrobbles={recentScrobblesList}
      topTracks={topTracks}
      topArtists={topArtists}
    />
  );
}
