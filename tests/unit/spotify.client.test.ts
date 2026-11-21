import { afterEach, describe, expect, it, vi } from "vitest";
import { SpotifyClient, SpotifyRateLimitError } from "../../src/modules/spotify/spotify.client.js";

const client = new SpotifyClient({
  clientId: "client-id",
  clientSecret: "client-secret",
  redirectUri: "http://127.0.0.1:3000/auth/spotify/callback",
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SpotifyClient", () => {
  it("parses currently playing track", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      is_playing: true,
      progress_ms: 12345,
      timestamp: 1000,
      currently_playing_type: "track",
      item: {
        id: "track-id",
        name: "Track Name",
        duration_ms: 200000,
        type: "track",
        artists: [{ name: "Artist 1" }, { name: "Artist 2" }],
        album: {
          name: "Album Name",
          artists: [{ name: "Album Artist" }],
        },
      },
    }), { status: 200 })));

    const result = await client.getCurrentlyPlaying("token");
    expect(result).not.toBeNull();
    expect(result?.track?.spotifyTrackId).toBe("track-id");
    expect(result?.track?.albumArtist).toBe("Album Artist");
    expect(result?.track?.artists).toEqual(["Artist 1", "Artist 2"]);
  });

  it("returns null for 204 no content", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    const result = await client.getCurrentlyPlaying("token");
    expect(result).toBeNull();
  });

  it("returns null track for episode playback", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      is_playing: true,
      progress_ms: 12345,
      timestamp: 1000,
      currently_playing_type: "episode",
      item: { type: "episode", id: "ep1", name: "Episode", duration_ms: 1000, artists: [], album: { name: "Show", artists: [] } },
    }), { status: 200 })));

    const result = await client.getCurrentlyPlaying("token");
    expect(result?.track).toBeNull();
    expect(result?.currentlyPlayingType).toBe("episode");
  });

  it("throws rate limit error with retry-after", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 429, headers: { "retry-after": "7" } })));
    await expect(client.getCurrentlyPlaying("token")).rejects.toBeInstanceOf(SpotifyRateLimitError);
  });
});
