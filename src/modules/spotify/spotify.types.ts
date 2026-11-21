export interface SpotifyTokenResponse {
  accessToken: string;
  tokenType: string;
  scope: string;
  expiresIn: number;
  refreshToken?: string;
}

export interface SpotifyProfile {
  id: string;
  accountId: string | null;
  displayName: string | null;
}

export interface SpotifyCurrentlyPlayingTrack {
  spotifyTrackId: string;
  name: string;
  albumName: string;
  albumArtist: string;
  artists: string[];
  durationMs: number;
  albumImageUrl?: string | null;
}

export interface SpotifyCurrentlyPlaying {
  isPlaying: boolean;
  progressMs: number | null;
  timestamp: number | null;
  currentlyPlayingType: string | null;
  track: SpotifyCurrentlyPlayingTrack | null;
}

export interface SpotifyCallbackQuery {
  code?: string | undefined;
  state?: string | undefined;
  error?: string | undefined;
}

export interface SpotifyCallbackResult {
  connected: boolean;
  spotifyUserId: string;
}
