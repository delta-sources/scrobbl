export interface Scrobble {
  id: string;
  userId: string;
  trackId: string;
  playedAt: Date;
  source: string;
  createdAt: Date;
}
