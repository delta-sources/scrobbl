import { and, eq, gt, isNull } from "drizzle-orm";
import type { Database } from "../../database/client.js";
import { oauthStates, spotifyAccounts } from "../../database/schema/index.js";

export interface OAuthStateRow {
  id: string;
  state: string;
  userId: string;
  expiresAt: Date;
  consumedAt: Date | null;
}

export interface SpotifyAccountRow {
  id: string;
  userId: string;
  spotifyUserId: string;
  accessTokenEncrypted: string;
  refreshTokenEncrypted: string;
  accessTokenExpiresAt: Date;
  scope: string | null;
  reauthRequired: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class SpotifyRepository {
  constructor(private readonly db: Database) {}

  async createOAuthState(values: { state: string; userId: string; expiresAt: Date }): Promise<void> {
    await this.db.insert(oauthStates).values(values);
  }

  async consumeOAuthState(state: string, now: Date): Promise<OAuthStateRow | undefined> {
    const [row] = await this.db
      .update(oauthStates)
      .set({ consumedAt: now })
      .where(
        and(
          eq(oauthStates.state, state),
          isNull(oauthStates.consumedAt),
          gt(oauthStates.expiresAt, now),
        ),
      )
      .returning({
        id: oauthStates.id,
        state: oauthStates.state,
        userId: oauthStates.userId,
        expiresAt: oauthStates.expiresAt,
        consumedAt: oauthStates.consumedAt,
      });
    return row;
  }

  async getAccountByUserId(userId: string): Promise<SpotifyAccountRow | undefined> {
    const [row] = await this.db
      .select({
        id: spotifyAccounts.id,
        userId: spotifyAccounts.userId,
        spotifyUserId: spotifyAccounts.spotifyUserId,
        accessTokenEncrypted: spotifyAccounts.accessTokenEncrypted,
        refreshTokenEncrypted: spotifyAccounts.refreshTokenEncrypted,
        accessTokenExpiresAt: spotifyAccounts.accessTokenExpiresAt,
        scope: spotifyAccounts.scope,
        reauthRequired: spotifyAccounts.reauthRequired,
        createdAt: spotifyAccounts.createdAt,
        updatedAt: spotifyAccounts.updatedAt,
      })
      .from(spotifyAccounts)
      .where(eq(spotifyAccounts.userId, userId))
      .limit(1);
    return row;
  }

  async upsertAccount(values: {
    userId: string;
    spotifyUserId: string;
    accessTokenEncrypted: string;
    refreshTokenEncrypted: string;
    accessTokenExpiresAt: Date;
    scope: string | null;
  }): Promise<SpotifyAccountRow> {
    const [row] = await this.db
      .insert(spotifyAccounts)
      .values({ ...values, reauthRequired: false })
      .onConflictDoUpdate({
        target: spotifyAccounts.userId,
        set: {
          spotifyUserId: values.spotifyUserId,
          accessTokenEncrypted: values.accessTokenEncrypted,
          refreshTokenEncrypted: values.refreshTokenEncrypted,
          accessTokenExpiresAt: values.accessTokenExpiresAt,
          scope: values.scope,
          reauthRequired: false,
          updatedAt: new Date(),
        },
      })
      .returning({
        id: spotifyAccounts.id,
        userId: spotifyAccounts.userId,
        spotifyUserId: spotifyAccounts.spotifyUserId,
        accessTokenEncrypted: spotifyAccounts.accessTokenEncrypted,
        refreshTokenEncrypted: spotifyAccounts.refreshTokenEncrypted,
        accessTokenExpiresAt: spotifyAccounts.accessTokenExpiresAt,
        scope: spotifyAccounts.scope,
        reauthRequired: spotifyAccounts.reauthRequired,
        createdAt: spotifyAccounts.createdAt,
        updatedAt: spotifyAccounts.updatedAt,
      });
    if (!row) {
      throw new Error("Failed to upsert Spotify account");
    }
    return row;
  }

  async updateTokens(userId: string, values: {
    accessTokenEncrypted: string;
    refreshTokenEncrypted: string;
    accessTokenExpiresAt: Date;
    scope: string | null;
  }): Promise<void> {
    await this.db
      .update(spotifyAccounts)
      .set({
        ...values,
        reauthRequired: false,
        updatedAt: new Date(),
      })
      .where(eq(spotifyAccounts.userId, userId));
  }

  async markReauthRequired(userId: string): Promise<void> {
    await this.db
      .update(spotifyAccounts)
      .set({ reauthRequired: true, updatedAt: new Date() })
      .where(eq(spotifyAccounts.userId, userId));
  }

  async listActiveAccounts(): Promise<SpotifyAccountRow[]> {
    return this.db
      .select({
        id: spotifyAccounts.id,
        userId: spotifyAccounts.userId,
        spotifyUserId: spotifyAccounts.spotifyUserId,
        accessTokenEncrypted: spotifyAccounts.accessTokenEncrypted,
        refreshTokenEncrypted: spotifyAccounts.refreshTokenEncrypted,
        accessTokenExpiresAt: spotifyAccounts.accessTokenExpiresAt,
        scope: spotifyAccounts.scope,
        reauthRequired: spotifyAccounts.reauthRequired,
        createdAt: spotifyAccounts.createdAt,
        updatedAt: spotifyAccounts.updatedAt,
      })
      .from(spotifyAccounts)
      .where(eq(spotifyAccounts.reauthRequired, false));
  }
}
