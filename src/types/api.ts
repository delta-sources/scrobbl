export interface ApiSuccess<T> {
  data: T;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface HealthResponse {
  status: "ok";
}

export interface UserResponse {
  id: string;
  username: string;
  createdAt: string;
  updatedAt: string;
}

export interface SpotifyAuthUrlResponse {
  authorizationUrl: string;
}

export interface SpotifyMeResponse {
  spotifyUserId: string;
  accountId: string | null;
  displayName: string | null;
}

export interface CurrentlyPlayingResponse {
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

export interface ScrobbleResponse {
  id: string;
  playedAt: string;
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
