import { eq } from "drizzle-orm";
import type { Database } from "../../database/client.js";
import { tracks } from "../../database/schema/index.js";
import type { TrackInput } from "./track.types.js";

export interface TrackRow {
  id: string;
  spotifyTrackId: string;
  name: string;
  albumName: string;
  albumArtist: string;
  artists: string[];
  durationMs: number;
  createdAt: Date;
}

export class TrackRepository {
  constructor(private readonly db: Database) {}

  async upsertBySpotifyId(input: TrackInput): Promise<TrackRow> {
    const [row] = await this.db
      .insert(tracks)
      .values(input)
      .onConflictDoUpdate({
        target: tracks.spotifyTrackId,
        set: {
          name: input.name,
          albumName: input.albumName,
          albumArtist: input.albumArtist,
          artists: input.artists,
          durationMs: input.durationMs,
        },
      })
      .returning({
        id: tracks.id,
        spotifyTrackId: tracks.spotifyTrackId,
        name: tracks.name,
        albumName: tracks.albumName,
        albumArtist: tracks.albumArtist,
        artists: tracks.artists,
        durationMs: tracks.durationMs,
        createdAt: tracks.createdAt,
      });
    if (!row) {
      throw new Error("Failed to upsert track");
    }
    return row;
  }

  async findById(id: string): Promise<TrackRow | undefined> {
    const [row] = await this.db
      .select({
        id: tracks.id,
        spotifyTrackId: tracks.spotifyTrackId,
        name: tracks.name,
        albumName: tracks.albumName,
        albumArtist: tracks.albumArtist,
        artists: tracks.artists,
        durationMs: tracks.durationMs,
        createdAt: tracks.createdAt,
      })
      .from(tracks)
      .where(eq(tracks.id, id))
      .limit(1);
    return row;
  }
}
