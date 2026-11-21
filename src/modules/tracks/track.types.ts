export interface TrackInput {
  spotifyTrackId?: string | null;
  name: string;
  albumName: string;
  albumArtist: string;
  artists: string[];
  durationMs: number;
  albumImageUrl?: string | null;
}
