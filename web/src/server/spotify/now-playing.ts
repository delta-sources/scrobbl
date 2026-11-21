import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { spotifyAccounts } from "@/server/db/schema";
import { getEnv } from "@/server/env";

function decrypt(payload: string, key: Buffer): string {
  const parts = payload.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") throw new Error("Invalid encrypted value");
  const [, ivRaw, tagRaw, ciphertextRaw] = parts;
  const iv = Buffer.from(ivRaw!, "base64");
  const tag = Buffer.from(tagRaw!, "base64");
  const ciphertext = Buffer.from(ciphertextRaw!, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

function encrypt(plaintext: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64"), tag.toString("base64"), ciphertext.toString("base64")].join(".");
}

async function refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; refreshToken?: string; expiresIn: number } | null> {
  const env = getEnv();
  const body = new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken });
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  if (!res.ok) return null;
  const json = await res.json() as { access_token: string; refresh_token?: string; expires_in: number };
  return { accessToken: json.access_token, refreshToken: json.refresh_token, expiresIn: json.expires_in };
}

export async function getLiveNowPlaying(userId: string): Promise<{ title: string; artist: string; imageUrl: string | null } | null> {
  try {
    const env = getEnv();
    const key = Buffer.from(env.TOKEN_ENCRYPTION_KEY, "base64");
    if (key.length !== 32) return null;

    const [account] = await db.select().from(spotifyAccounts).where(eq(spotifyAccounts.userId, userId)).limit(1);
    if (!account || account.reauthRequired) return null;

    let accessToken = decrypt(account.accessTokenEncrypted, key);
    if (account.accessTokenExpiresAt.getTime() <= Date.now() + 60_000) {
      const refreshToken = decrypt(account.refreshTokenEncrypted, key);
      const refreshed = await refreshAccessToken(refreshToken);
      if (!refreshed) return null;
      accessToken = refreshed.accessToken;
      const nextRefresh = refreshed.refreshToken ?? refreshToken;
      await db.update(spotifyAccounts).set({
        accessTokenEncrypted: encrypt(accessToken, key),
        refreshTokenEncrypted: encrypt(nextRefresh, key),
        accessTokenExpiresAt: new Date(Date.now() + refreshed.expiresIn * 1000),
        updatedAt: new Date(),
      }).where(eq(spotifyAccounts.id, account.id));
    }

    const res = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (res.status === 204 || res.status === 404) return null;
    if (!res.ok) return null;
    const text = await res.text();
    if (!text) return null;
    const json = JSON.parse(text) as { is_playing?: boolean; item?: { type?: string; name?: string; artists?: { name: string }[]; album?: { images?: { url: string }[] } } };
    if (!json.is_playing || json.item?.type !== "track") return null;
    return {
      title: json.item.name ?? "Unknown track",
      artist: json.item.artists?.[0]?.name ?? "Unknown artist",
      imageUrl: json.item.album?.images?.[0]?.url ?? null,
    };
  } catch {
    return null;
  }
}
