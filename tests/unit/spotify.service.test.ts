import { beforeEach, describe, expect, it, vi } from "vitest";
import { SpotifyService } from "../../src/modules/spotify/spotify.service.js";
import { SpotifyTokenError } from "../../src/modules/spotify/spotify.client.js";

const key = Buffer.alloc(32, 7);

function createService() {
  const repo = {
    createOAuthState: vi.fn().mockResolvedValue(undefined),
    consumeOAuthState: vi.fn(),
    getAccountByUserId: vi.fn(),
    upsertAccount: vi.fn().mockResolvedValue({}),
    updateTokens: vi.fn().mockResolvedValue(undefined),
    markReauthRequired: vi.fn().mockResolvedValue(undefined),
    listActiveAccounts: vi.fn().mockResolvedValue([]),
  };
  const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const config = {
    databaseUrl: "",
    spotifyClientId: "client-id",
    spotifyClientSecret: "client-secret",
    spotifyRedirectUri: "http://127.0.0.1:3000/callback",
    tokenEncryptionKey: key,
    port: 3000,
    logLevel: "info" as const,
    pollIntervalMs: 15000,
    pollConcurrency: 2,
    scrobbleMinTrackMs: 30000,
    scrobbleMaxPercent: 0.5,
    scrobbleMaxMs: 240000,
  };
  const service = new SpotifyService(config, repo as never, logger);
  return { service, repo, logger };
}

describe("SpotifyService", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("creates authorization URL and stores state", async () => {
    const { service, repo } = createService();
    const url = await service.createAuthorizationUrl("user-1");
    expect(url).toContain("https://accounts.spotify.com/authorize?");
    expect(url).toContain("state=");
    expect(url).toContain("scope=user-read-currently-playing+user-read-private");
    expect(repo.createOAuthState).toHaveBeenCalledOnce();
  });

  it("rejects invalid or expired oauth state", async () => {
    const { service, repo } = createService();
    repo.consumeOAuthState.mockResolvedValue(undefined);
    await expect(service.handleCallback({ code: "c", state: "s" })).rejects.toMatchObject({
      code: "INVALID_OAUTH_STATE",
    });
  });

  it("exchanges code, encrypts tokens, and stores account", async () => {
    const { service, repo } = createService();
    repo.consumeOAuthState.mockResolvedValue({ id: "1", state: "s", userId: "user-1", expiresAt: new Date(), consumedAt: new Date() });

    const client = (service as unknown as { client: { exchangeAuthorizationCode: (...args: unknown[]) => unknown; getProfile: (...args: unknown[]) => unknown } }).client;
    client.exchangeAuthorizationCode = vi.fn().mockResolvedValue({
      accessToken: "access-token",
      tokenType: "Bearer",
      scope: "user-read-currently-playing user-read-private",
      expiresIn: 3600,
      refreshToken: "refresh-token",
    });
    client.getProfile = vi.fn().mockResolvedValue({ id: "spotify-user", accountId: "acc", displayName: "Name" });

    const result = await service.handleCallback({ code: "code", state: "state" });
    expect(result).toEqual({ connected: true, spotifyUserId: "spotify-user" });
    expect(repo.upsertAccount).toHaveBeenCalledOnce();
    const upsertArg = repo.upsertAccount.mock.calls[0]?.[0] as { accessTokenEncrypted: string; refreshTokenEncrypted: string };
    expect(upsertArg.accessTokenEncrypted).not.toContain("access-token");
    expect(upsertArg.refreshTokenEncrypted).not.toContain("refresh-token");
  });

  it("marks account for reauth on invalid_grant refresh", async () => {
    const { service, repo } = createService();
    const account = {
      id: "a1",
      userId: "user-1",
      spotifyUserId: "sp1",
      accessTokenEncrypted: "v1.invalid.invalid.invalid",
      refreshTokenEncrypted: "v1.invalid.invalid.invalid",
      accessTokenExpiresAt: new Date(Date.now() - 1000),
      scope: null,
      reauthRequired: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const { encryptString } = await import("../../src/util/crypto.js");
    account.accessTokenEncrypted = encryptString("old-access", key);
    account.refreshTokenEncrypted = encryptString("old-refresh", key);
    repo.getAccountByUserId.mockResolvedValue(account);

    const client = (service as unknown as { client: { refreshAccessToken: (...args: unknown[]) => unknown } }).client;
    client.refreshAccessToken = vi.fn().mockRejectedValue(new SpotifyTokenError("invalid_grant"));

    await expect(service.getSpotifyProfile("user-1")).rejects.toMatchObject({ code: "SPOTIFY_REAUTH_REQUIRED" });
    expect(repo.markReauthRequired).toHaveBeenCalledWith("user-1");
  });
});
