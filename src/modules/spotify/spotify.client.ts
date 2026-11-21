import { z } from "zod";
import { AppError } from "../../util/errors.js";
import type { SpotifyCurrentlyPlaying, SpotifyProfile, SpotifyTokenResponse } from "./spotify.types.js";

const tokenResponseSchema = z.object({
  access_token: z.string(),
  token_type: z.string(),
  scope: z.string().optional().default(""),
  expires_in: z.number(),
  refresh_token: z.string().optional(),
});

const profileSchema = z.object({
  id: z.string(),
  account_id: z.string().nullable().optional(),
  display_name: z.string().nullable().optional(),
});

const artistSchema = z.object({
  name: z.string(),
});

const imageSchema = z.object({
  url: z.string(),
}).loose();

const trackItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  duration_ms: z.number().int().nonnegative(),
  artists: z.array(artistSchema).default([]),
  album: z.object({
    name: z.string(),
    artists: z.array(artistSchema).default([]),
    images: z.array(imageSchema).optional(),
  }),
  type: z.string(),
}).loose();

const currentlyPlayingSchema = z.object({
  is_playing: z.boolean(),
  progress_ms: z.number().int().nullable().optional(),
  timestamp: z.number().int().optional(),
  currently_playing_type: z.string().optional(),
  item: trackItemSchema.nullable().optional(),
});

export interface SpotifyClientConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export class SpotifyClient {
  constructor(private readonly config: SpotifyClientConfig) {}

  createAuthorizationUrl(state: string, scopes: string[]): string {
    const params = new URLSearchParams({
      response_type: "code",
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      state,
      scope: scopes.join(" "),
    });
    return `https://accounts.spotify.com/authorize?${params.toString()}`;
  }

  async exchangeAuthorizationCode(code: string): Promise<SpotifyTokenResponse> {
    return this.requestToken(new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: this.config.redirectUri,
    }));
  }

  async refreshAccessToken(refreshToken: string): Promise<SpotifyTokenResponse> {
    return this.requestToken(new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }));
  }

  async getProfile(accessToken: string): Promise<SpotifyProfile> {
    const response = await this.apiRequest("/v1/me", accessToken);
    const parsed = profileSchema.parse(response);
    return {
      id: parsed.id,
      accountId: parsed.account_id ?? null,
      displayName: parsed.display_name ?? null,
    };
  }

  async getCurrentlyPlaying(accessToken: string): Promise<SpotifyCurrentlyPlaying | null> {
    const response = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (response.status === 204) {
      return null;
    }

    if (response.status === 401) {
      throw new AppError("Spotify access token is invalid", 401, "SPOTIFY_UNAUTHORIZED");
    }

    if (response.status === 429) {
      const retryAfter = response.headers.get("retry-after");
      throw new SpotifyRateLimitError(retryAfter ? Number(retryAfter) : undefined);
    }

    if (!response.ok) {
      throw new AppError("Failed to fetch currently playing track", 502, "SPOTIFY_API_ERROR");
    }

    const text = await response.text();
    if (!text) {
      return null;
    }

    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return null;
    }
    const parsed = currentlyPlayingSchema.parse(json);
    const item = parsed.item;
    const track = item?.type === "track"
      ? {
          spotifyTrackId: item.id,
          name: item.name,
          albumName: item.album.name,
          albumArtist: item.album.artists[0]?.name ?? item.artists[0]?.name ?? "Unknown Artist",
          artists: item.artists.map((artist) => artist.name),
          durationMs: item.duration_ms,
          albumImageUrl: item.album.images?.[0]?.url ?? null,
        }
      : null;

    return {
      isPlaying: parsed.is_playing,
      progressMs: parsed.progress_ms ?? null,
      timestamp: parsed.timestamp ?? null,
      currentlyPlayingType: parsed.currently_playing_type ?? null,
      track,
    };
  }

  private async requestToken(body: URLSearchParams): Promise<SpotifyTokenResponse> {
    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });

    const text = await response.text();
    let json: unknown = {};
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = {};
      }
    }
    if (!response.ok) {
      if (response.status === 400 || response.status === 401) {
        const err = typeof json === "object" && json && "error" in json ? String((json).error) : "invalid_request";
        throw new SpotifyTokenError(err);
      }
      throw new AppError("Failed to request Spotify token", 502, "SPOTIFY_TOKEN_ERROR");
    }

    const parsed = tokenResponseSchema.parse(json);
    return {
      accessToken: parsed.access_token,
      tokenType: parsed.token_type,
      scope: parsed.scope,
      expiresIn: parsed.expires_in,
      ...(parsed.refresh_token ? { refreshToken: parsed.refresh_token } : {}),
    };
  }

  private async apiRequest(path: string, accessToken: string): Promise<unknown> {
    const response = await fetch(`https://api.spotify.com${path}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (response.status === 401) {
      throw new AppError("Spotify access token is invalid", 401, "SPOTIFY_UNAUTHORIZED");
    }
    if (response.status === 429) {
      const retryAfter = response.headers.get("retry-after");
      throw new SpotifyRateLimitError(retryAfter ? Number(retryAfter) : undefined);
    }
    if (!response.ok) {
      throw new AppError("Spotify API request failed", 502, "SPOTIFY_API_ERROR");
    }
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }
}

export class SpotifyRateLimitError extends Error {
  readonly retryAfterSeconds: number | undefined;

  constructor(retryAfterSeconds?: number) {
    super("Spotify rate limit exceeded");
    this.name = "SpotifyRateLimitError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class SpotifyTokenError extends Error {
  readonly spotifyError: string;

  constructor(spotifyError: string) {
    super(`Spotify token error: ${spotifyError}`);
    this.name = "SpotifyTokenError";
    this.spotifyError = spotifyError;
  }
}
