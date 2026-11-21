export interface ScrobbleTrackInput {
  spotifyTrackId?: string | null;
  provider?: string;
  providerTrackId?: string;
  name: string;
  albumName: string;
  albumArtist: string;
  artists: string[];
  durationMs: number;
  albumImageUrl?: string | null;
}

export interface ScrobbleCandidate {
  userId: string;
  track: ScrobbleTrackInput;
  playedAt: Date;
  source: string;
}

export interface ScrobbleListItem {
  id: string;
  playedAt: Date;
  source: string;
  track: {
    id: string;
    spotifyTrackId: string | null;
    name: string;
    albumName: string;
    albumArtist: string;
    artists: string[];
    durationMs: number;
    albumImageUrl: string | null;
  };
}

export interface ListScrobblesInput {
  limit: number;
  before?: Date;
}

export interface ScrobbleQualificationConfig {
  minTrackMs: number;
  maxPercent: number;
  maxMs: number;
}
