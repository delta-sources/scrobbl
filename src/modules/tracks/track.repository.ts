import { and, eq } from "drizzle-orm";
import type { Database } from "../../database/client.js";
import { trackProviderIds, tracks } from "../../database/schema/index.js";
import type { TrackInput } from "./track.types.js";

export interface TrackRow {
  id: string;
  spotifyTrackId: string | null;
  name: string;
  albumName: string;
  albumArtist: string;
  artists: string[];
  durationMs: number;
  albumImageUrl: string | null;
  createdAt: Date;
}

const trackSelect = {
  id: tracks.id,
  spotifyTrackId: tracks.spotifyTrackId,
  name: tracks.name,
  albumName: tracks.albumName,
  albumArtist: tracks.albumArtist,
  artists: tracks.artists,
  durationMs: tracks.durationMs,
  albumImageUrl: tracks.albumImageUrl,
  createdAt: tracks.createdAt,
};

export class TrackRepository {
  constructor(private readonly db: Database) {}

  async upsertBySpotifyId(input: TrackInput & { spotifyTrackId: string }): Promise<TrackRow> {
    return this.upsertByProvider("spotify", input.spotifyTrackId, input);
  }

  async upsertByProvider(provider: string, providerTrackId: string, input: TrackInput): Promise<TrackRow> {
    const existing = await this.findByProvider(provider, providerTrackId);
    if (existing) {
      const [row] = await this.db
        .update(tracks)
        .set({
          name: input.name,
          albumName: input.albumName,
          albumArtist: input.albumArtist,
          artists: input.artists,
          durationMs: input.durationMs,
          ...(input.albumImageUrl !== undefined ? { albumImageUrl: input.albumImageUrl } : {}),
          ...(provider === "spotify" ? { spotifyTrackId: providerTrackId } : {}),
        })
        .where(eq(tracks.id, existing.id))
        .returning(trackSelect);
      return row ?? existing;
    }

    const [row] = await this.db
      .insert(tracks)
      .values({
        spotifyTrackId: provider === "spotify" ? providerTrackId : (input.spotifyTrackId ?? null),
        name: input.name,
        albumName: input.albumName,
        albumArtist: input.albumArtist,
        artists: input.artists,
        durationMs: input.durationMs,
        albumImageUrl: input.albumImageUrl ?? null,
      })
      .returning(trackSelect);
    if (!row) throw new Error("Failed to insert track");

    await this.db
      .insert(trackProviderIds)
      .values({ trackId: row.id, provider, providerTrackId })
      .onConflictDoNothing({ target: [trackProviderIds.provider, trackProviderIds.providerTrackId] });

    return row;
  }

  async createGeneric(input: TrackInput): Promise<TrackRow> {
    const [row] = await this.db
      .insert(tracks)
      .values({
        spotifyTrackId: input.spotifyTrackId ?? null,
        name: input.name,
        albumName: input.albumName,
        albumArtist: input.albumArtist,
        artists: input.artists,
        durationMs: input.durationMs,
        albumImageUrl: input.albumImageUrl ?? null,
      })
      .returning(trackSelect);
    if (!row) throw new Error("Failed to insert track");
    return row;
  }

  async findByProvider(provider: string, providerTrackId: string): Promise<TrackRow | undefined> {
    const [row] = await this.db
      .select(trackSelect)
      .from(trackProviderIds)
      .innerJoin(tracks, eq(trackProviderIds.trackId, tracks.id))
      .where(and(eq(trackProviderIds.provider, provider), eq(trackProviderIds.providerTrackId, providerTrackId)))
      .limit(1);
    return row;
  }

  async findById(id: string): Promise<TrackRow | undefined> {
    const [row] = await this.db.select(trackSelect).from(tracks).where(eq(tracks.id, id)).limit(1);
    return row;
  }
}
