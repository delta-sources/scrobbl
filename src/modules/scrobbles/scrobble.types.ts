export interface ScrobbleCandidate {
  userId: string;
  track: {
    spotifyTrackId: string;
    name: string;
    albumName: string;
    albumArtist: string;
    artists: string[];
    durationMs: number;
  };
  playedAt: Date;
  source: "spotify";
}

export interface ScrobbleListItem {
  id: string;
  playedAt: Date;
  source: string;
  track: {
    id: string;
    spotifyTrackId: string;
    name: string;
    albumName: string;
    albumArtist: string;
    artists: string[];
    durationMs: number;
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
