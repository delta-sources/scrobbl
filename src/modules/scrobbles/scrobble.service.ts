import type { ScrobbleQualificationConfig, ScrobbleCandidate, ScrobbleListItem, ListScrobblesInput } from "./scrobble.types.js";
import type { ScrobbleRepository } from "./scrobble.repository.js";
import type { TrackService } from "../tracks/track.service.js";

export interface SubmitScrobbleResult {
  qualified: boolean;
  created: boolean;
  scrobble?: ScrobbleListItem;
}

export class ScrobbleService {
  constructor(
    private readonly scrobbleRepository: ScrobbleRepository,
    private readonly trackService: TrackService,
    private readonly qualification: ScrobbleQualificationConfig,
  ) {}

  isQualified(durationMs: number, listenedMs: number): boolean {
    if (durationMs <= this.qualification.minTrackMs) {
      return false;
    }
    const threshold = Math.min(durationMs * this.qualification.maxPercent, this.qualification.maxMs);
    return listenedMs >= threshold;
  }

  async submitIfQualified(candidate: ScrobbleCandidate, listenedMs: number): Promise<{ qualified: boolean; created: boolean; id?: string }> {
    const result = await this.submit(candidate, listenedMs);
    return { qualified: result.qualified, created: result.created, ...(result.scrobble ? { id: result.scrobble.id } : {}) };
  }

  async submit(candidate: ScrobbleCandidate, listenedMs: number): Promise<SubmitScrobbleResult> {
    if (!this.isQualified(candidate.track.durationMs, listenedMs)) {
      return { qualified: false, created: false };
    }

    const track = await this.trackService.ensureTrack(candidate.track);
    const created = await this.scrobbleRepository.createIfNotExists({
      userId: candidate.userId,
      trackId: track.id,
      playedAt: candidate.playedAt,
      source: candidate.source,
    });

    if (!created) {
      return { qualified: true, created: false };
    }

    return {
      qualified: true,
      created: true,
      scrobble: {
        id: created.id,
        playedAt: candidate.playedAt,
        source: candidate.source,
        track: {
          id: track.id,
          spotifyTrackId: track.spotifyTrackId,
          name: track.name,
          albumName: track.albumName,
          albumArtist: track.albumArtist,
          artists: track.artists,
          durationMs: track.durationMs,
          albumImageUrl: track.albumImageUrl,
        },
      },
    };
  }

  async listScrobbles(userId: string, input: ListScrobblesInput): Promise<ScrobbleListItem[]> {
    return this.scrobbleRepository.listByUser(userId, input);
  }
}
