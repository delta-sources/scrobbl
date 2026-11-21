export interface Track {
  id: string;
  spotifyTrackId: string | null;
  name: string;
  albumName: string;
  albumArtist: string;
  artists: string[];
  durationMs: number;
  albumImageUrl: string | null;
  createdAt: Date;
}
