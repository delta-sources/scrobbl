import { and, desc, eq, lt } from "drizzle-orm";
import type { Database } from "../../database/client.js";
import { scrobbles, tracks } from "../../database/schema/index.js";
import type { ListScrobblesInput, ScrobbleListItem } from "./scrobble.types.js";

export class ScrobbleRepository {
  constructor(private readonly db: Database) {}

  async createIfNotExists(values: {
    userId: string;
    trackId: string;
    playedAt: Date;
    source: string;
  }): Promise<{ id: string } | null> {
    const [row] = await this.db
      .insert(scrobbles)
      .values(values)
      .onConflictDoNothing({
        target: [scrobbles.userId, scrobbles.trackId, scrobbles.playedAt],
      })
      .returning({ id: scrobbles.id });
    return row ?? null;
  }

  async listByUser(userId: string, input: ListScrobblesInput): Promise<ScrobbleListItem[]> {
    const conditions = [eq(scrobbles.userId, userId)];
    if (input.before) {
      conditions.push(lt(scrobbles.playedAt, input.before));
    }

    const rows = await this.db
      .select({
        id: scrobbles.id,
        playedAt: scrobbles.playedAt,
        source: scrobbles.source,
        trackId: tracks.id,
        spotifyTrackId: tracks.spotifyTrackId,
        name: tracks.name,
        albumName: tracks.albumName,
        albumArtist: tracks.albumArtist,
        artists: tracks.artists,
        durationMs: tracks.durationMs,
        albumImageUrl: tracks.albumImageUrl,
      })
      .from(scrobbles)
      .innerJoin(tracks, eq(scrobbles.trackId, tracks.id))
      .where(and(...conditions))
      .orderBy(desc(scrobbles.playedAt))
      .limit(input.limit);

    return rows.map((row) => ({
      id: row.id,
      playedAt: row.playedAt,
      source: row.source,
      track: {
        id: row.trackId,
        spotifyTrackId: row.spotifyTrackId,
        name: row.name,
        albumName: row.albumName,
        albumArtist: row.albumArtist,
        artists: row.artists,
        durationMs: row.durationMs,
        albumImageUrl: row.albumImageUrl,
      },
    }));
  }
}
