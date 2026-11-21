export type SourceId = "youtube_music" | "soundcloud";

export interface TrackMetadata {
  source: SourceId;
  providerTrackId?: string;
  trackUrl?: string;
  title: string;
  artist: string;
  album: string;
  albumArtist?: string;
  durationMs: number;
  artworkUrl?: string | null;
}

export interface PlaybackState {
  metadata: TrackMetadata | null;
  isPlaying: boolean;
  progressMs: number;
  fetchedAt: number;
}

export interface ScrobbleSettings {
  apiBaseUrl: string;
  apiKey: string;
}

export interface ExtensionStatus {
  connected: boolean;
  apiBaseUrl: string;
  hasApiKey: boolean;
  currentTrack: TrackMetadata | null;
  isPlaying: boolean;
  progressMs: number;
  scrobbleState: "idle" | "tracking" | "qualified" | "submitted" | "error";
  lastError?: string;
  lastScrobbledAt?: string;
}

export type ContentMessage =
  | { type: "PLAYBACK_UPDATE"; payload: PlaybackState }
  | { type: "PLAYBACK_CLEARED" };

export type RuntimeMessage =
  | { type: "GET_STATUS" }
  | { type: "SAVE_SETTINGS"; payload: ScrobbleSettings }
  | { type: "CLEAR_SETTINGS" }
  | { type: "TEST_CONNECTION" };
