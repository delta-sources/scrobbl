import { and, count, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { lovedTracks, nowPlaying, scrobbles, tracks, users } from "@/server/db/schema";
import { ApiCompatError } from "../errors";
import { requireApiApp, requireParam } from "../context";

function periodStart(period: string | undefined): Date | null {
  const now = Date.now();
  switch (period) {
    case "7day": return new Date(now - 7 * 86400000);
    case "1month": return new Date(now - 30 * 86400000);
    case "3month": return new Date(now - 90 * 86400000);
    case "6month": return new Date(now - 180 * 86400000);
    case "12month": return new Date(now - 365 * 86400000);
    default: return null;
  }
}

async function getUserByName(username: string) {
  const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1);
  if (!user) throw new ApiCompatError(6, "User not found");
  return user;
}

export async function userGetInfo(params: Record<string, string>) {
  await requireApiApp(params);
  const username = requireParam(params, "user");
  const user = await getUserByName(username);
  const [playcount] = await db.select({ value: count() }).from(scrobbles).where(eq(scrobbles.userId, user.id));
  const avatar = user.avatarUrl ?? "";
  return {
    user: {
      name: user.username,
      url: "",
      playcount: String(Number(playcount?.value ?? 0)),
      artist_count: "0",
      track_count: "0",
      album_count: "0",
      image: [
        { "#text": avatar, size: "small" },
        { "#text": avatar, size: "medium" },
        { "#text": avatar, size: "large" },
        { "#text": avatar, size: "extralarge" },
      ],
      registered: { unixtime: String(Math.floor(user.createdAt.getTime() / 1000)), "#text": user.createdAt.toISOString() },
    },
  };
}

export async function userGetRecentTracks(params: Record<string, string>) {
  await requireApiApp(params);
  const username = requireParam(params, "user");
  const user = await getUserByName(username);
  const limit = Math.min(200, Math.max(1, Number(params["limit"] ?? 50)));
  const page = Math.max(1, Number(params["page"] ?? 1));
  const from = params["from"] ? new Date(Number(params["from"]) * 1000) : null;
  const to = params["to"] ? new Date(Number(params["to"]) * 1000) : null;

  const conditions = [eq(scrobbles.userId, user.id)];
  if (from) conditions.push(gte(scrobbles.playedAt, from));
  if (to) conditions.push(lte(scrobbles.playedAt, to));

  const [totalRow] = await db.select({ value: count() }).from(scrobbles).where(and(...conditions));
  const rows = await db
    .select({ playedAt: scrobbles.playedAt, trackName: tracks.name, artist: tracks.albumArtist, album: tracks.albumName })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(and(...conditions))
    .orderBy(desc(scrobbles.playedAt))
    .limit(limit)
    .offset((page - 1) * limit);

  const items: Record<string, unknown>[] = rows.map((r) => ({
    artist: { "#text": r.artist },
    name: r.trackName,
    album: { "#text": r.album },
    url: "",
    date: { uts: String(Math.floor(r.playedAt.getTime() / 1000)), "#text": r.playedAt.toUTCString() },
  }));

  if (page === 1) {
    const [np] = await db.select().from(nowPlaying).where(eq(nowPlaying.userId, user.id)).limit(1);
    if (np && Date.now() - np.updatedAt.getTime() < 10 * 60 * 1000) {
      items.unshift({
        "@attr": { nowplaying: "true" },
        artist: { "#text": np.artist },
        name: np.track,
        album: { "#text": np.album ?? "" },
        url: "",
      });
    }
  }

  const total = Number(totalRow?.value ?? 0);
  return {
    recenttracks: {
      "@attr": { user: user.username, page: String(page), perPage: String(limit), totalPages: String(Math.max(1, Math.ceil(total / limit))), total: String(total) },
      track: items,
    },
  };
}

export async function userGetLovedTracks(params: Record<string, string>) {
  await requireApiApp(params);
  const username = requireParam(params, "user");
  const user = await getUserByName(username);
  const limit = Math.min(200, Math.max(1, Number(params["limit"] ?? 50)));
  const page = Math.max(1, Number(params["page"] ?? 1));
  const [totalRow] = await db.select({ value: count() }).from(lovedTracks).where(eq(lovedTracks.userId, user.id));
  const rows = await db.select().from(lovedTracks).where(eq(lovedTracks.userId, user.id)).orderBy(desc(lovedTracks.lovedAt)).limit(limit).offset((page - 1) * limit);
  const total = Number(totalRow?.value ?? 0);
  return {
    lovedtracks: {
      "@attr": { user: user.username, page: String(page), perPage: String(limit), totalPages: String(Math.max(1, Math.ceil(total / limit))), total: String(total) },
      track: rows.map((r) => ({
        name: r.track,
        artist: { name: r.artist },
        date: { uts: String(Math.floor(r.lovedAt.getTime() / 1000)), "#text": r.lovedAt.toUTCString() },
        url: "",
      })),
    },
  };
}

export async function userGetTopTracks(params: Record<string, string>) {
  await requireApiApp(params);
  const username = requireParam(params, "user");
  const user = await getUserByName(username);
  const limit = Math.min(200, Math.max(1, Number(params["limit"] ?? 50)));
  const page = Math.max(1, Number(params["page"] ?? 1));
  const start = periodStart(params["period"]);
  const conditions = [eq(scrobbles.userId, user.id)];
  if (start) conditions.push(gte(scrobbles.playedAt, start));
  const rows = await db
    .select({ name: tracks.name, artist: tracks.albumArtist, playcount: count() })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(and(...conditions))
    .groupBy(tracks.id, tracks.name, tracks.albumArtist)
    .orderBy(desc(count()))
    .limit(limit)
    .offset((page - 1) * limit);
  return {
    toptracks: {
      "@attr": { user: user.username, page: String(page), perPage: String(limit), totalPages: "1", total: String(rows.length) },
      track: rows.map((r, i) => ({ "@attr": { rank: String((page - 1) * limit + i + 1) }, name: r.name, playcount: String(r.playcount), artist: { name: r.artist }, url: "" })),
    },
  };
}

export async function userGetTopArtists(params: Record<string, string>) {
  await requireApiApp(params);
  const username = requireParam(params, "user");
  const user = await getUserByName(username);
  const limit = Math.min(200, Math.max(1, Number(params["limit"] ?? 50)));
  const page = Math.max(1, Number(params["page"] ?? 1));
  const start = periodStart(params["period"]);
  const conditions = [eq(scrobbles.userId, user.id)];
  if (start) conditions.push(gte(scrobbles.playedAt, start));
  const rows = await db
    .select({ artist: tracks.albumArtist, playcount: count() })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(and(...conditions))
    .groupBy(tracks.albumArtist)
    .orderBy(desc(count()))
    .limit(limit)
    .offset((page - 1) * limit);
  return {
    topartists: {
      "@attr": { user: user.username, page: String(page), perPage: String(limit), totalPages: "1", total: String(rows.length) },
      artist: rows.map((r, i) => ({ "@attr": { rank: String((page - 1) * limit + i + 1) }, name: r.artist, playcount: String(r.playcount), url: "" })),
    },
  };
}

export async function userGetTopAlbums(params: Record<string, string>) {
  await requireApiApp(params);
  const username = requireParam(params, "user");
  const user = await getUserByName(username);
  const limit = Math.min(200, Math.max(1, Number(params["limit"] ?? 50)));
  const page = Math.max(1, Number(params["page"] ?? 1));
  const start = periodStart(params["period"]);
  const conditions = [eq(scrobbles.userId, user.id)];
  if (start) conditions.push(gte(scrobbles.playedAt, start));
  const rows = await db
    .select({ album: tracks.albumName, artist: tracks.albumArtist, playcount: count() })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .where(and(...conditions))
    .groupBy(tracks.albumName, tracks.albumArtist)
    .orderBy(desc(count()))
    .limit(limit)
    .offset((page - 1) * limit);
  return {
    topalbums: {
      "@attr": { user: user.username, page: String(page), perPage: String(limit), totalPages: "1", total: String(rows.length) },
      album: rows.map((r, i) => ({ "@attr": { rank: String((page - 1) * limit + i + 1) }, name: r.album, playcount: String(r.playcount), artist: { name: r.artist }, url: "" })),
    },
  };
}
