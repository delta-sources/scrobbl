import type { PlaybackState, TrackMetadata } from "../shared/types";
import type { SiteAdapter } from "./base";

function text(sel: string): string {
  const el = document.querySelector(sel);
  return el?.textContent?.trim() ?? "";
}

function parseTime(value: string): number {
  const parts = value.trim().split(":").map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return ((parts[0]! * 3600) + (parts[1]! * 60) + parts[2]!) * 1000;
  if (parts.length === 2) return ((parts[0]! * 60) + parts[1]!) * 1000;
  return 0;
}

function getArtwork(): string | null {
  const mediaArt = navigator.mediaSession.metadata?.artwork?.[0]?.src;
  if (mediaArt) return mediaArt;
  const img = document.querySelector<HTMLImageElement>("ytmusic-player-bar img#img, ytmusic-player-bar img");
  return img?.src ?? null;
}

export const youtubeMusicAdapter: SiteAdapter = {
  id: "youtube_music",
  matches: (url) => url.includes("music.youtube.com"),
  getPlaybackState(): PlaybackState | null {
    const media = navigator.mediaSession.metadata;
    const title = media?.title?.trim() || text("ytmusic-player-bar .title");
    const artist = media?.artist?.trim() || text("ytmusic-player-bar .byline a") || text("ytmusic-player-bar .byline");
    if (!title || !artist) return null;

    const video = document.querySelector<HTMLVideoElement>("video");
    const progressMs = Math.max(0, Math.floor((video?.currentTime ?? 0) * 1000));
    const durationMs = Math.max(0, Math.floor((video?.duration ?? 0) * 1000)) || parseTime(text("ytmusic-player-bar .time-info .duration, .time-info.ytmusic-player-bar"));

    const album = media?.album?.trim() || "";
    const artworkUrl = getArtwork();
    const url = location.href;

    const metadata: TrackMetadata = {
      source: "youtube_music",
      trackUrl: url,
      title,
      artist,
      album: album || title,
      albumArtist: artist,
      durationMs: durationMs || 0,
      artworkUrl,
    };

    return {
      metadata,
      isPlaying: navigator.mediaSession.playbackState === "playing" || (video ? !video.paused : false),
      progressMs,
      fetchedAt: Date.now(),
    };
  },
};
