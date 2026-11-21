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
  const img = document.querySelector<HTMLImageElement>(".playControls__soundBadge .image__lightOutline span, .playbackSoundBadge__avatar span");
  const bg = img?.style.backgroundImage;
  const m = bg?.match(/url\(["']?(.*?)["']?\)/);
  if (m?.[1]) return m[1];
  const imgEl = document.querySelector<HTMLImageElement>(".playbackSoundBadge__avatar img");
  return imgEl?.src ?? null;
}

export const soundcloudAdapter: SiteAdapter = {
  id: "soundcloud",
  matches: (url) => url.includes("soundcloud.com"),
  getPlaybackState(): PlaybackState | null {
    const media = navigator.mediaSession.metadata;
    const title = media?.title?.trim() || text(".playbackSoundBadge__titleLink span:nth-child(2)") || text(".playbackSoundBadge__titleLink");
    const artist = media?.artist?.trim() || text(".playbackSoundBadge__lightLink");
    if (!title || !artist) return null;

    const progressMs = parseTime(text(".playbackTimeline__timePassed span[aria-hidden='true']")) || parseTime(text(".playbackTimeline__timePassed span:last-child"));
    const durationMs = parseTime(text(".playbackTimeline__duration span[aria-hidden='true']")) || parseTime(text(".playbackTimeline__duration span:last-child"));
    const isPlaying = navigator.mediaSession.playbackState === "playing" || !!document.querySelector(".playControl.playing");
    const artworkUrl = getArtwork();
    const link = document.querySelector<HTMLAnchorElement>(".playbackSoundBadge__titleLink");
    const trackUrl = link?.href ?? location.href;

    const metadata: TrackMetadata = {
      source: "soundcloud",
      trackUrl,
      title,
      artist,
      album: media?.album?.trim() || title,
      albumArtist: artist,
      durationMs: durationMs || 0,
      artworkUrl,
    };

    return {
      metadata,
      isPlaying,
      progressMs,
      fetchedAt: Date.now(),
    };
  },
};
