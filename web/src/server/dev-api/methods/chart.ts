import { count, desc } from "drizzle-orm";
import { db } from "@/server/db";
import { scrobbles, tracks } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { requireApiApp } from "../context";

export async function chartGetTopTracks(params: Record<string, string>) {
  await requireApiApp(params);
  const limit = Math.min(100, Number(params["limit"] ?? 50));
  const page = Math.max(1, Number(params["page"] ?? 1));
  const rows = await db
    .select({ name: tracks.name, artist: tracks.albumArtist, playcount: count() })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .groupBy(tracks.id, tracks.name, tracks.albumArtist)
    .orderBy(desc(count()))
    .limit(limit)
    .offset((page - 1) * limit);
  return {
    tracks: {
      "@attr": { page: String(page), perPage: String(limit), totalPages: "1", total: String(rows.length) },
      track: rows.map((r) => ({ name: r.name, playcount: String(r.playcount), listeners: "0", artist: { name: r.artist }, url: "" })),
    },
  };
}

export async function chartGetTopArtists(params: Record<string, string>) {
  await requireApiApp(params);
  const limit = Math.min(100, Number(params["limit"] ?? 50));
  const page = Math.max(1, Number(params["page"] ?? 1));
  const rows = await db
    .select({ artist: tracks.albumArtist, playcount: count() })
    .from(scrobbles)
    .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
    .groupBy(tracks.albumArtist)
    .orderBy(desc(count()))
    .limit(limit)
    .offset((page - 1) * limit);
  return {
    artists: {
      "@attr": { page: String(page), perPage: String(limit), totalPages: "1", total: String(rows.length) },
      artist: rows.map((r) => ({ name: r.artist, playcount: String(r.playcount), listeners: "0", url: "" })),
    },
  };
}
