import { config } from "./config.js";

async function scrobblGet(method, extra = {}) {
  const params = new URLSearchParams({
    method,
    api_key: config.apiKey,
    format: "json",
    ...extra,
  });

  const res = await fetch(`${config.apiUrl}/api/2.0/?${params.toString()}`);
  const data = await res.json().catch(() => ({}));

  if (!res.ok || data.error) {
    const msg = data.message || data.error || `HTTP ${res.status}`;
    const err = new Error(String(msg));
    err.code = data.error;
    throw err;
  }
  return data;
}

export async function getUserInfo(user) {
  return scrobblGet("user.getInfo", { user });
}

export async function getRecentTracks(user, limit = 1) {
  return scrobblGet("user.getRecentTracks", { user, limit: String(limit) });
}

export async function getTopTracks(user, period = "7day", limit = 10) {
  return scrobblGet("user.getTopTracks", { user, period, limit: String(limit) });
}

/** Normalize recenttracks payload into { nowPlaying, last } */
export function pickNowOrLast(recentPayload) {
  const tracks = recentPayload?.recenttracks?.track;
  if (!tracks) return { nowPlaying: null, last: null };
  const list = Array.isArray(tracks) ? tracks : [tracks];
  if (list.length === 0) return { nowPlaying: null, last: null };

  const first = list[0];
  const isNp = first?.["@attr"]?.nowplaying === "true";
  if (isNp) {
    return {
      nowPlaying: {
        title: first.name,
        artist: first.artist?.["#text"] || first.artist?.name || "Unknown",
        album: first.album?.["#text"] || "",
        image: pickImage(first.image),
      },
      last: null,
    };
  }

  return {
    nowPlaying: null,
    last: {
      title: first.name,
      artist: first.artist?.["#text"] || first.artist?.name || "Unknown",
      album: first.album?.["#text"] || "",
      image: pickImage(first.image),
      playedAt: first.date?.["#text"] || null,
    },
  };
}

function pickImage(images) {
  if (!Array.isArray(images)) return null;
  const order = ["extralarge", "large", "medium", "small"];
  for (const size of order) {
    const hit = images.find((i) => i.size === size && i["#text"]);
    if (hit?.["#text"]) return hit["#text"];
  }
  const any = images.find((i) => i["#text"]);
  return any?.["#text"] || null;
}
