import { count, eq, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { scrobbles, tracks } from "@/server/db/schema";
import { requireApiApp, requireParam } from "../context";

export async function albumGetInfo(params: Record<string, string>) {
  await requireApiApp(params);
  const artist = requireParam(params, "artist");
  const album = requireParam(params, "album");
  const [row] = await db.select({ playcount: count() }).from(scrobbles).innerJoin(tracks, eq(scrobbles.trackId, tracks.id)).where(eq(tracks.albumName, album));
  return {
    album: {
      name: album,
      artist,
      url: "",
      listeners: "0",
      playcount: String(Number(row?.playcount ?? 0)),
      tracks: { track: [] },
    },
  };
}

export async function albumSearch(params: Record<string, string>) {
  await requireApiApp(params);
  const q = requireParam(params, "album").toLowerCase();
  const limit = Math.min(100, Number(params["limit"] ?? 30));
  const page = Math.max(1, Number(params["page"] ?? 1));
  const rows = await db
    .selectDistinct({ album: tracks.albumName, artist: tracks.albumArtist })
    .from(tracks)
    .where(sql`lower(${tracks.albumName}) like ${`%${q}%`}`)
    .limit(limit)
    .offset((page - 1) * limit);
  return {
    results: {
      "@attr": { page: String(page), perPage: String(limit), totalResults: String(rows.length), totalPages: "1" },
      albummatches: { album: rows.map((r) => ({ name: r.album, artist: r.artist, url: "" })) },
    },
  };
}
