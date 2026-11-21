export function isQualified(durationMs: number, listenedMs: number): boolean {
  if (durationMs <= 30000) return false;
  const threshold = Math.min(durationMs * 0.5, 240000);
  return listenedMs >= threshold;
}

export function trackKey(source: string, title: string, artist: string): string {
  return `${source}::${title.toLowerCase().trim()}::${artist.toLowerCase().trim()}`;
}
