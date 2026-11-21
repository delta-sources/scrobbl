import { createHash } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { lovedTracks, nowPlaying, scrobbles, tracks, users } from "@/server/db/schema";
import { ApiCompatError } from "../errors";
import { requireApiApp, requireParam, requireSession } from "../context";

function lfmTrackId(artist: string, track: string, album: string): string {
  return `lfm_${createHash("md5").update(`${artist.toLowerCase()}|||${track.toLowerCase()}|||${album.toLowerCase()}`).digest("hex")}`;
}

async function ensureTrack(artist: string, track: string, album?: string, durationMs?: number) {
  const albumName = album?.trim() || "Unknown Album";
  const spotifyTrackId = lfmTrackId(artist, track, albumName);
  const [existing] = await db.select().from(tracks).where(eq(tracks.spotifyTrackId, spotifyTrackId)).limit(1);
  if (existing) return existing;
  const [created] = await db
    .insert(tracks)
    .values({
      spotifyTrackId,
      name: track,
      albumName,
      albumArtist: artist,
      artists: [artist],
      durationMs: Math.max(1, durationMs ?? 180000),
    })
    .onConflictDoUpdate({
      target: tracks.spotifyTrackId,
      set: { name: track, albumName, albumArtist: artist, artists: [artist] },
    })
    .returning();
  return created!;
}

function extractIndexed(params: Record<string, string>, key: string): string[] {
  const values: string[] = [];
  if (params[key] !== undefined) values.push(params[key]);
  for (let i = 0; i < 50; i++) {
    const v = params[`${key}[${i}]`];
    if (v !== undefined) values[i] = v;
  }
  return values.filter((v) => v !== undefined);
}

export async function trackUpdateNowPlaying(params: Record<string, string>) {
  const { user } = await requireSession(params);
  const artist = requireParam(params, "artist");
  const track = requireParam(params, "track");
  const album = params["album"] || null;
  const durationMs = params["duration"] ? Number(params["duration"]) * 1000 : null;

  await db
    .insert(nowPlaying)
    .values({ userId: user.id, artist, track, album, durationMs, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: nowPlaying.userId,
      set: { artist, track, album, durationMs, updatedAt: new Date() },
    });

  return {
    nowplaying: {
      artist: { corrected: "0", "#text": artist },
      track: { corrected: "0", "#text": track },
      album: { corrected: "0", "#text": album ?? "" },
      albumArtist: { corrected: "0", "#text": artist },
      ignoredMessage: { code: "0", "#text": "" },
    },
  };
}

export async function trackScrobble(params: Record<string, string>) {
  const { user } = await requireSession(params);
  const artists = extractIndexed(params, "artist");
  const trackNames = extractIndexed(params, "track");
  const timestamps = extractIndexed(params, "timestamp");
  const albums = extractIndexed(params, "album");
  const durations = extractIndexed(params, "duration");

  const count = Math.max(artists.length, trackNames.length, timestamps.length);
  if (count === 0) throw new ApiCompatError(6, "Missing required scrobble parameters");

  const accepted: Record<string, unknown>[] = [];
  let ignored = 0;

  for (let i = 0; i < Math.min(count, 50); i++) {
    const artist = artists[i];
    const trackName = trackNames[i];
    const ts = timestamps[i];
    if (!artist || !trackName || !ts) {
      ignored++;
      continue;
    }
    const playedAt = new Date(Number(ts) * 1000);
    if (Number.isNaN(playedAt.getTime())) {
      ignored++;
      continue;
    }
    const album = albums[i];
    const durationMs = durations[i] ? Number(durations[i]) * 1000 : undefined;
    const t = await ensureTrack(artist, trackName, album, durationMs);
    try {
      await db.insert(scrobbles).values({
        userId: user.id,
        trackId: t.id,
        playedAt,
        source: "api",
      }).onConflictDoNothing();
      accepted.push({
        artist: { corrected: "0", "#text": artist },
        track: { corrected: "0", "#text": trackName },
        album: { corrected: "0", "#text": album ?? "" },
        albumArtist: { corrected: "0", "#text": artist },
        timestamp: ts,
        ignoredMessage: { code: "0", "#text": "" },
      });
    } catch {
      ignored++;
    }
  }

  return {
    scrobbles: {
      "@attr": { accepted: String(accepted.length), ignored: String(ignored) },
      scrobble: accepted.length === 1 ? accepted[0] : accepted,
    },
  };
}

export async function trackLove(params: Record<string, string>) {
  const { user } = await requireSession(params);
  const artist = requireParam(params, "artist");
  const track = requireParam(params, "track");
  await db.insert(lovedTracks).values({ userId: user.id, artist, track }).onConflictDoNothing();
  return {};
}

export async function trackUnlove(params: Record<string, string>) {
  const { user } = await requireSession(params);
  const artist = requireParam(params, "artist");
  const track = requireParam(params, "track");
  await db.delete(lovedTracks).where(and(eq(lovedTracks.userId, user.id), eq(lovedTracks.artist, artist), eq(lovedTracks.track, track)));
  return {};
}

export async function trackGetInfo(params: Record<string, string>) {
  await requireApiApp(params);
  const artist = requireParam(params, "artist");
  const track = requireParam(params, "track");
  const [row] = await db.select().from(tracks).where(and(eq(tracks.albumArtist, artist), eq(tracks.name, track))).limit(1);
  return {
    track: {
      name: track,
      artist: { name: artist },
      album: row ? { title: row.albumName, artist: row.albumArtist } : undefined,
      duration: row ? String(row.durationMs) : "0",
      listeners: "0",
      playcount: "0",
      url: "",
    },
  };
}

export async function trackSearch(params: Record<string, string>) {
  await requireApiApp(params);
  const q = requireParam(params, "track").toLowerCase();
  const limit = Math.min(100, Number(params["limit"] ?? 30));
  const page = Math.max(1, Number(params["page"] ?? 1));
  const rows = await db.select().from(tracks).where(sql`lower(${tracks.name}) like ${`%${q}%`}`).limit(limit).offset((page - 1) * limit);
  return {
    results: {
      "@attr": { page: String(page), perPage: String(limit), totalResults: String(rows.length), totalPages: "1" },
      trackmatches: {
        track: rows.map((r) => ({ name: r.name, artist: r.albumArtist, url: "", listeners: "0" })),
      },
    },
  };
}
