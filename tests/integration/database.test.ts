import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { createDatabaseConnection } from "../../src/database/client.js";
import { runMigrations } from "../../src/database/migrate.js";
import { ApiKeyRepository } from "../../src/modules/api-keys/api-key.repository.js";
import { ScrobbleRepository } from "../../src/modules/scrobbles/scrobble.repository.js";
import { SpotifyRepository } from "../../src/modules/spotify/spotify.repository.js";
import { TrackRepository } from "../../src/modules/tracks/track.repository.js";
import { UserRepository } from "../../src/modules/users/user.repository.js";

const databaseUrl = process.env["DATABASE_URL_TEST"] ?? "postgres://postgres:postgres@localhost:5432/scrobbl_test";
const connection = createDatabaseConnection(databaseUrl);

async function resetDb(): Promise<void> {
  await connection.db.execute(sql`TRUNCATE TABLE dashboard_sessions, api_keys, oauth_states, scrobbles, spotify_accounts, tracks, users RESTART IDENTITY CASCADE`);
}

describe("database integration", () => {
  beforeAll(async () => {
    await runMigrations(connection.db);
  });

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await connection.close();
  });

  it("enforces unique spotify track ids", async () => {
    const tracks = new TrackRepository(connection.db);
    await tracks.upsertBySpotifyId({
      spotifyTrackId: "sp-track-1",
      name: "Song",
      albumName: "Album",
      albumArtist: "Album Artist",
      artists: ["Artist"],
      durationMs: 180000,
    });
    const second = await tracks.upsertBySpotifyId({
      spotifyTrackId: "sp-track-1",
      name: "Song Updated",
      albumName: "Album",
      albumArtist: "Album Artist",
      artists: ["Artist"],
      durationMs: 180000,
    });
    expect(second.name).toBe("Song Updated");
    const count = await connection.db.execute(sql`SELECT COUNT(*)::int AS count FROM tracks`);
    expect(count.rows[0]?.["count"]).toBe(1);
  });

  it("prevents duplicate spotify account connections", async () => {
    const users = new UserRepository(connection.db);
    const spotify = new SpotifyRepository(connection.db);
    const user1 = await users.create({ username: "u1", passwordHash: null });
    const user2 = await users.create({ username: "u2", passwordHash: null });

    await spotify.upsertAccount({
      userId: user1.id,
      spotifyUserId: "spotify-user-1",
      accessTokenEncrypted: "a",
      refreshTokenEncrypted: "r",
      accessTokenExpiresAt: new Date(),
      scope: null,
    });

    await expect(spotify.upsertAccount({
      userId: user2.id,
      spotifyUserId: "spotify-user-1",
      accessTokenEncrypted: "a2",
      refreshTokenEncrypted: "r2",
      accessTokenExpiresAt: new Date(),
      scope: null,
    })).rejects.toThrow();
  });

  it("prevents duplicate scrobbles at database level", async () => {
    const users = new UserRepository(connection.db);
    const tracks = new TrackRepository(connection.db);
    const scrobbles = new ScrobbleRepository(connection.db);
    const user = await users.create({ username: "u1", passwordHash: null });
    const track = await tracks.upsertBySpotifyId({
      spotifyTrackId: "sp-track-1",
      name: "Song",
      albumName: "Album",
      albumArtist: "Album Artist",
      artists: ["Artist"],
      durationMs: 180000,
    });
    const playedAt = new Date("2026-01-01T00:00:00.000Z");

    const first = await scrobbles.createIfNotExists({ userId: user.id, trackId: track.id, playedAt, source: "spotify" });
    const second = await scrobbles.createIfNotExists({ userId: user.id, trackId: track.id, playedAt, source: "spotify" });

    expect(first).not.toBeNull();
    expect(second).toBeNull();
    const count = await connection.db.execute(sql`SELECT COUNT(*)::int AS count FROM scrobbles`);
    expect(count.rows[0]?.["count"]).toBe(1);
  });

  it("stores and revokes api keys", async () => {
    const users = new UserRepository(connection.db);
    const apiKeys = new ApiKeyRepository(connection.db);
    const user = await users.create({ username: "u1", passwordHash: null });

    const created = await apiKeys.create({ userId: user.id, name: "Test", keyHash: "hash1", keyPrefix: "scb_test" });
    expect(created.name).toBe("Test");

    const active = await apiKeys.findActiveByHash("hash1");
    expect(active?.userId).toBe(user.id);

    const revoked = await apiKeys.revoke(user.id, created.id);
    expect(revoked).toBe(true);
    const afterRevoke = await apiKeys.findActiveByHash("hash1");
    expect(afterRevoke).toBeUndefined();
  });
});
