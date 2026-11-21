import { randomBytes } from "node:crypto";
import type { AppConfig } from "../../client/config.js";
import { decryptString, encryptString } from "../../util/crypto.js";
import { AppError, isUniqueViolation } from "../../util/errors.js";
import type { Logger } from "../../util/logger.js";
import { SpotifyClient, SpotifyTokenError } from "./spotify.client.js";
import type { SpotifyRepository} from "./spotify.repository.js";
import { type SpotifyAccountRow } from "./spotify.repository.js";
import type { SpotifyCallbackQuery, SpotifyCallbackResult, SpotifyCurrentlyPlaying, SpotifyProfile } from "./spotify.types.js";

const STATE_TTL_MS = 10 * 60 * 1000;
const TOKEN_REFRESH_SKEW_MS = 60 * 1000;
const SPOTIFY_SCOPES = ["user-read-currently-playing", "user-read-private"];

export class SpotifyService {
  private readonly client: SpotifyClient;

  constructor(
    private readonly config: AppConfig,
    private readonly repository: SpotifyRepository,
    private readonly logger: Logger,
  ) {
    this.client = new SpotifyClient({
      clientId: config.spotifyClientId,
      clientSecret: config.spotifyClientSecret,
      redirectUri: config.spotifyRedirectUri,
    });
  }

  async createAuthorizationUrl(userId: string): Promise<string> {
    const state = randomBytes(32).toString("base64url");
    await this.repository.createOAuthState({
      state,
      userId,
      expiresAt: new Date(Date.now() + STATE_TTL_MS),
    });
    return this.client.createAuthorizationUrl(state, SPOTIFY_SCOPES);
  }

  async handleCallback(query: SpotifyCallbackQuery): Promise<SpotifyCallbackResult> {
    if (query.error) {
      throw new AppError(`Spotify authorization failed: ${query.error}`, 400, "SPOTIFY_AUTH_ERROR");
    }
    if (!query.code || !query.state) {
      throw new AppError("Missing code or state", 400, "INVALID_CALLBACK");
    }

    const oauthState = await this.repository.consumeOAuthState(query.state, new Date());
    if (!oauthState) {
      throw new AppError("Invalid or expired OAuth state", 400, "INVALID_OAUTH_STATE");
    }

    const tokens = await this.client.exchangeAuthorizationCode(query.code);
    if (!tokens.refreshToken) {
      throw new AppError("Spotify did not return a refresh token", 502, "SPOTIFY_TOKEN_MISSING_REFRESH_TOKEN");
    }

    const profile = await this.client.getProfile(tokens.accessToken);
    const accessTokenEncrypted = encryptString(tokens.accessToken, this.config.tokenEncryptionKey);
    const refreshTokenEncrypted = encryptString(tokens.refreshToken, this.config.tokenEncryptionKey);
    const accessTokenExpiresAt = new Date(Date.now() + tokens.expiresIn * 1000);

    try {
      await this.repository.upsertAccount({
        userId: oauthState.userId,
        spotifyUserId: profile.id,
        accessTokenEncrypted,
        refreshTokenEncrypted,
        accessTokenExpiresAt,
        scope: tokens.scope || null,
      });
    } catch (error) {
      if (isUniqueViolation(error, "spotify_accounts_spotify_user_id_unique")) {
        throw new AppError("This Spotify account is already connected", 409, "SPOTIFY_ACCOUNT_ALREADY_CONNECTED");
      }
      throw error;
    }

    this.logger.info("spotify account connected", { userId: oauthState.userId, spotifyUserId: profile.id });
    return { connected: true, spotifyUserId: profile.id };
  }

  async getSpotifyProfile(userId: string): Promise<SpotifyProfile> {
    const account = await this.getRequiredAccount(userId);
    const accessToken = await this.getValidAccessToken(account);
    try {
      return await this.client.getProfile(accessToken);
    } catch (error) {
      if (this.isUnauthorizedError(error)) {
        const refreshedToken = await this.refreshAccountToken(account);
        return this.client.getProfile(refreshedToken);
      }
      throw error;
    }
  }

  async getCurrentlyPlaying(userId: string): Promise<{
    isPlaying: boolean;
    progressMs: number | null;
    timestamp: number | null;
    currentlyPlayingType: string | null;
    track: {
      spotifyTrackId: string;
      name: string;
      albumName: string;
      albumArtist: string;
      artists: string[];
      durationMs: number;
    } | null;
  }> {
    const account = await this.getRequiredAccount(userId);
    const accessToken = await this.getValidAccessToken(account);
    const fetchCurrent = async (token: string) => this.client.getCurrentlyPlaying(token);
    let current: SpotifyCurrentlyPlaying | null;
    try {
      current = await fetchCurrent(accessToken);
    } catch (error) {
      if (this.isUnauthorizedError(error)) {
        const refreshedToken = await this.refreshAccountToken(account);
        current = await fetchCurrent(refreshedToken);
      } else {
        throw error;
      }
    }

    if (!current) {
      return {
        isPlaying: false,
        progressMs: null,
        timestamp: null,
        currentlyPlayingType: null,
        track: null,
      };
    }

    return {
      isPlaying: current.isPlaying,
      progressMs: current.progressMs,
      timestamp: current.timestamp,
      currentlyPlayingType: current.currentlyPlayingType,
      track: current.track,
    };
  }

  async getCurrentlyPlayingForAccount(account: SpotifyAccountRow): Promise<SpotifyCurrentlyPlaying | null> {
    const accessToken = await this.getValidAccessToken(account);
    try {
      return await this.client.getCurrentlyPlaying(accessToken);
    } catch (error) {
      if (this.isUnauthorizedError(error)) {
        const refreshedToken = await this.refreshAccountToken(account);
        return this.client.getCurrentlyPlaying(refreshedToken);
      }
      throw error;
    }
  }

  async getValidAccessToken(account: SpotifyAccountRow): Promise<string> {
    if (account.reauthRequired) {
      throw new AppError("Spotify account requires reauthorization", 409, "SPOTIFY_REAUTH_REQUIRED");
    }
    if (account.accessTokenExpiresAt.getTime() - TOKEN_REFRESH_SKEW_MS > Date.now()) {
      return decryptString(account.accessTokenEncrypted, this.config.tokenEncryptionKey);
    }
    return this.refreshAccountToken(account);
  }

  async refreshAccountToken(account: SpotifyAccountRow): Promise<string> {
    const refreshToken = decryptString(account.refreshTokenEncrypted, this.config.tokenEncryptionKey);
    try {
      const tokens = await this.client.refreshAccessToken(refreshToken);
      const nextRefreshToken = tokens.refreshToken ?? refreshToken;
      await this.repository.updateTokens(account.userId, {
        accessTokenEncrypted: encryptString(tokens.accessToken, this.config.tokenEncryptionKey),
        refreshTokenEncrypted: encryptString(nextRefreshToken, this.config.tokenEncryptionKey),
        accessTokenExpiresAt: new Date(Date.now() + tokens.expiresIn * 1000),
        scope: tokens.scope || account.scope,
      });
      return tokens.accessToken;
    } catch (error) {
      if (error instanceof SpotifyTokenError && error.spotifyError === "invalid_grant") {
        await this.repository.markReauthRequired(account.userId);
        throw new AppError("Spotify account requires reauthorization", 409, "SPOTIFY_REAUTH_REQUIRED");
      }
      throw error;
    }
  }

  async listActiveAccounts(): Promise<SpotifyAccountRow[]> {
    return this.repository.listActiveAccounts();
  }

  private async getRequiredAccount(userId: string): Promise<SpotifyAccountRow> {
    const account = await this.repository.getAccountByUserId(userId);
    if (!account) {
      throw new AppError("Spotify account not connected", 404, "SPOTIFY_ACCOUNT_NOT_CONNECTED");
    }
    return account;
  }

  private isUnauthorizedError(error: unknown): boolean {
    return error instanceof AppError && error.code === "SPOTIFY_UNAUTHORIZED";
  }
}
