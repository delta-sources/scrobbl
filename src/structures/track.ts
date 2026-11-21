export interface Track {
  id: string;
  spotifyTrackId: string;
  name: string;
  albumName: string;
  albumArtist: string;
  artists: string[];
  durationMs: number;
  createdAt: Date;
}
