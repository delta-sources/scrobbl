export interface PlaybackSnapshot {
  userId: string;
  spotifyTrackId: string;
  name: string;
  albumName: string;
  albumArtist: string;
  artists: string[];
  durationMs: number;
  progressMs: number | null;
  isPlaying: boolean;
  spotifyTimestamp: number | null;
  fetchedAt: Date;
  source: "spotify";
}

export interface TrackPlayState {
  spotifyTrackId: string;
  name: string;
  albumName: string;
  albumArtist: string;
  artists: string[];
  durationMs: number;
  albumImageUrl?: string | null;
  startedAt: Date;
  listenedMs: number;
  lastProgressMs: number | null;
  lastFetchedAt: Date;
  scrobbled: boolean;
}
