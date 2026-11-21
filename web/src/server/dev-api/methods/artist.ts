import { count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { scrobbles, tracks } from "@/server/db/schema";
import { requireApiApp, requireParam } from "../context";

export async function artistGetInfo(params: Record<string, string>) {
  await requireApiApp(params);
  const artist = requireParam(params, "artist");
  const [row] = await db.select({ playcount: count() }).from(scrobbles).innerJoin(tracks, eq(scrobbles.trackId, tracks.id)).where(eq(tracks.albumArtist, artist));
  return {
    artist: {
      name: artist,
      url: "",
      stats: { listeners: "0", playcount: String(Number(row?.playcount ?? 0)) },
      bio: { summary: "", content: "" },
    },
  };
}

export async function artistSearch(params: Record<string, string>) {
  await requireApiApp(params);
  const q = requireParam(params, "artist").toLowerCase();
  const limit = Math.min(100, Number(params["limit"] ?? 30));
  const page = Math.max(1, Number(params["page"] ?? 1));
  const rows = await db
    .selectDistinct({ artist: tracks.albumArtist })
    .from(tracks)
    .where(sql`lower(${tracks.albumArtist}) like ${`%${q}%`}`)
    .limit(limit)
    .offset((page - 1) * limit);
  return {
    results: {
      "@attr": { page: String(page), perPage: String(limit), totalResults: String(rows.length), totalPages: "1" },
      artistmatches: { artist: rows.map((r) => ({ name: r.artist, url: "", listeners: "0" })) },
    },
  };
}
