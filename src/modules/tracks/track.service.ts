import type { TrackInput } from "./track.types.js";
import type { TrackRepository, TrackRow } from "./track.repository.js";

export class TrackService {
  constructor(private readonly trackRepository: TrackRepository) {}

  async ensureTrack(input: TrackInput & { provider?: string; providerTrackId?: string }): Promise<TrackRow> {
    const provider = input.provider;
    const providerTrackId = input.providerTrackId ?? (provider === "spotify" ? input.spotifyTrackId ?? undefined : undefined);
    if (provider && providerTrackId) {
      return this.trackRepository.upsertByProvider(provider, providerTrackId, input);
    }
    if (input.spotifyTrackId) {
      return this.trackRepository.upsertBySpotifyId({ ...input, spotifyTrackId: input.spotifyTrackId });
    }
    return this.trackRepository.createGeneric(input);
  }
}
