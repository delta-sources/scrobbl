import type { ScrobbleService } from "../scrobbles/scrobble.service.js";
import type { TrackPlayState } from "./listening.types.js";

export interface CurrentPlayback {
  isPlaying: boolean;
  progressMs: number | null;
  timestamp: number | null;
  currentlyPlayingType: string | null;
  track: {
    spotifyTrackId: string;
    name: string;
    albumName: string;
    albumArtist: string;
    artists: string[];
    durationMs: number;
    albumImageUrl?: string | null;
  } | null;
}

export class ListeningService {
  private readonly states = new Map<string, TrackPlayState>();

  constructor(private readonly scrobbleService: ScrobbleService) {}

  async processCurrentPlayback(userId: string, current: CurrentPlayback | null, fetchedAt: Date): Promise<void> {
    const track = current?.currentlyPlayingType === "track" ? current.track : null;
    const previous = this.states.get(userId);

    if (!track) {
      if (previous) {
        previous.lastFetchedAt = fetchedAt;
      }
      return;
    }

    const progressMs = current?.progressMs ?? null;
    const isPlaying = current?.isPlaying ?? false;

    if (previous?.spotifyTrackId !== track.spotifyTrackId) {
      if (previous) {
        await this.finalize(previous, userId);
      }
      this.states.set(userId, {
        spotifyTrackId: track.spotifyTrackId,
        name: track.name,
        albumName: track.albumName,
        albumArtist: track.albumArtist,
        artists: track.artists,
        durationMs: track.durationMs,
        albumImageUrl: track.albumImageUrl ?? null,
        startedAt: this.estimateStartedAt(fetchedAt, progressMs),
        listenedMs: 0,
        lastProgressMs: progressMs,
        lastFetchedAt: fetchedAt,
        scrobbled: false,
      });
      if (isPlaying && progressMs !== null) {
        const state = this.states.get(userId);
        if (state) {
          state.lastProgressMs = progressMs;
        }
      }
      return;
    }

    previous.lastFetchedAt = fetchedAt;
    if (isPlaying && progressMs !== null && previous.lastProgressMs !== null) {
      const delta = progressMs - previous.lastProgressMs;
      if (delta > 0 && delta <= 30_000) {
        previous.listenedMs += delta;
      } else if (delta < -10_000) {
        await this.finalize(previous, userId);
        this.states.set(userId, {
          spotifyTrackId: track.spotifyTrackId,
          name: track.name,
          albumName: track.albumName,
          albumArtist: track.albumArtist,
          artists: track.artists,
          durationMs: track.durationMs,
          albumImageUrl: track.albumImageUrl ?? null,
          startedAt: this.estimateStartedAt(fetchedAt, progressMs),
          listenedMs: 0,
          lastProgressMs: progressMs,
          lastFetchedAt: fetchedAt,
          scrobbled: false,
        });
        return;
      }
    }

    if (progressMs !== null) {
      previous.lastProgressMs = progressMs;
    }

    if (!previous.scrobbled) {
      const result = await this.scrobbleService.submitIfQualified(
        {
          userId,
          track: {
            spotifyTrackId: previous.spotifyTrackId,
            provider: "spotify",
            providerTrackId: previous.spotifyTrackId,
            name: previous.name,
            albumName: previous.albumName,
            albumArtist: previous.albumArtist,
            artists: previous.artists,
            durationMs: previous.durationMs,
            albumImageUrl: previous.albumImageUrl ?? null,
          },
          playedAt: previous.startedAt,
          source: "spotify",
        },
        previous.listenedMs,
      );
      if (result.qualified) {
        previous.scrobbled = true;
      }
    }
  }

  async finalizeAll(): Promise<void> {
    for (const [userId, state] of this.states.entries()) {
      await this.finalize(state, userId);
    }
  }

  private async finalize(state: TrackPlayState, userId: string): Promise<void> {
    if (state.scrobbled) {
      return;
    }
    const result = await this.scrobbleService.submitIfQualified(
      {
        userId,
        track: {
          spotifyTrackId: state.spotifyTrackId,
          provider: "spotify",
          providerTrackId: state.spotifyTrackId,
          name: state.name,
          albumName: state.albumName,
          albumArtist: state.albumArtist,
          artists: state.artists,
          durationMs: state.durationMs,
          albumImageUrl: state.albumImageUrl ?? null,
        },
        playedAt: state.startedAt,
        source: "spotify",
      },
      state.listenedMs,
    );
    if (result.qualified) {
      state.scrobbled = true;
    }
  }

  private estimateStartedAt(fetchedAt: Date, progressMs: number | null): Date {
    if (progressMs === null || progressMs < 0) {
      return fetchedAt;
    }
    return new Date(fetchedAt.getTime() - progressMs);
  }

  clearUserState(userId: string): void {
    this.states.delete(userId);
  }
}
