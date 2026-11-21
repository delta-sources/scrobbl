import type { PlaybackState, TrackMetadata } from "../shared/types";

export interface SiteAdapter {
  id: TrackMetadata["source"];
  matches(url: string): boolean;
  getPlaybackState(): PlaybackState | null;
}
