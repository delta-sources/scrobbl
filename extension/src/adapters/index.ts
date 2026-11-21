import type { SiteAdapter } from "./base";
import { soundcloudAdapter } from "./soundcloud";
import { youtubeMusicAdapter } from "./youtube-music";

const adapters: SiteAdapter[] = [youtubeMusicAdapter, soundcloudAdapter];

export function getAdapter(url: string): SiteAdapter | null {
  return adapters.find((a) => a.matches(url)) ?? null;
}
