import { z } from "zod";
import { parseEncryptionKey } from "../util/crypto.js";

const logLevelSchema = z.enum(["debug", "info", "warn", "error"]);

const configSchema = z.object({
  DATABASE_URL: z.string().min(1),
  SPOTIFY_CLIENT_ID: z.string().min(1),
  SPOTIFY_CLIENT_SECRET: z.string().min(1),
  SPOTIFY_REDIRECT_URI: z.url(),
  TOKEN_ENCRYPTION_KEY: z.string().min(1),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: logLevelSchema.default("info"),
  POLL_INTERVAL_MS: z.coerce.number().int().min(5000).max(300000).default(15000),
  POLL_CONCURRENCY: z.coerce.number().int().min(1).max(10).default(2),
  SCROBBLE_MIN_TRACK_MS: z.coerce.number().int().min(0).default(30000),
  SCROBBLE_MAX_PERCENT: z.coerce.number().min(0).max(1).default(0.5),
  SCROBBLE_MAX_MS: z.coerce.number().int().min(1).default(240000),
});

export interface AppConfig {
  databaseUrl: string;
  spotifyClientId: string;
  spotifyClientSecret: string;
  spotifyRedirectUri: string;
  tokenEncryptionKey: Buffer;
  port: number;
  logLevel: z.infer<typeof logLevelSchema>;
  pollIntervalMs: number;
  pollConcurrency: number;
  scrobbleMinTrackMs: number;
  scrobbleMaxPercent: number;
  scrobbleMaxMs: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = configSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid configuration: ${issues}`);
  }

  return {
    databaseUrl: parsed.data.DATABASE_URL,
    spotifyClientId: parsed.data.SPOTIFY_CLIENT_ID,
    spotifyClientSecret: parsed.data.SPOTIFY_CLIENT_SECRET,
    spotifyRedirectUri: parsed.data.SPOTIFY_REDIRECT_URI,
    tokenEncryptionKey: parseEncryptionKey(parsed.data.TOKEN_ENCRYPTION_KEY),
    port: parsed.data.PORT,
    logLevel: parsed.data.LOG_LEVEL,
    pollIntervalMs: parsed.data.POLL_INTERVAL_MS,
    pollConcurrency: parsed.data.POLL_CONCURRENCY,
    scrobbleMinTrackMs: parsed.data.SCROBBLE_MIN_TRACK_MS,
    scrobbleMaxPercent: parsed.data.SCROBBLE_MAX_PERCENT,
    scrobbleMaxMs: parsed.data.SCROBBLE_MAX_MS,
  };
}
