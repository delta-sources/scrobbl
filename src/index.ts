import { buildApp } from "./client/app.js";
import { loadConfig } from "./client/config.js";
import { createDatabaseConnection } from "./database/client.js";
import { ApiKeyRepository } from "./modules/api-keys/api-key.repository.js";
import { ApiKeyService } from "./modules/api-keys/api-key.service.js";
import { ListeningPoller } from "./modules/listening/listening.poller.js";
import { ListeningService } from "./modules/listening/listening.service.js";
import { ScrobbleRepository } from "./modules/scrobbles/scrobble.repository.js";
import { ScrobbleService } from "./modules/scrobbles/scrobble.service.js";
import { SpotifyRepository } from "./modules/spotify/spotify.repository.js";
import { SpotifyService } from "./modules/spotify/spotify.service.js";
import { TrackRepository } from "./modules/tracks/track.repository.js";
import { TrackService } from "./modules/tracks/track.service.js";
import { UserRepository } from "./modules/users/user.repository.js";
import { UserService } from "./modules/users/user.service.js";
import { createLogger } from "./util/logger.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const logger = createLogger(config.logLevel);
  const database = createDatabaseConnection(config.databaseUrl);

  const userRepository = new UserRepository(database.db);
  const apiKeyRepository = new ApiKeyRepository(database.db);
  const spotifyRepository = new SpotifyRepository(database.db);
  const trackRepository = new TrackRepository(database.db);
  const scrobbleRepository = new ScrobbleRepository(database.db);

  const userService = new UserService(userRepository);
  const apiKeyService = new ApiKeyService(apiKeyRepository, userRepository);
  const spotifyService = new SpotifyService(config, spotifyRepository, logger);
  const trackService = new TrackService(trackRepository);
  const scrobbleService = new ScrobbleService(scrobbleRepository, trackService, {
    minTrackMs: config.scrobbleMinTrackMs,
    maxPercent: config.scrobbleMaxPercent,
    maxMs: config.scrobbleMaxMs,
  });
  const listeningService = new ListeningService(scrobbleService);
  const poller = new ListeningPoller(spotifyService, listeningService, logger, {
    intervalMs: config.pollIntervalMs,
    concurrency: config.pollConcurrency,
  });

  const app = buildApp({
    config,
    logger,
    userService,
    apiKeyService,
    spotifyService,
    scrobbleService,
  });

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    logger.info("shutdown started", { signal });
    await poller.stop();
    await app.close();
    await database.close();
    logger.info("shutdown complete");
    process.exit(0);
  };

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });
  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });

  await app.listen({ port: config.port, host: "0.0.0.0" });
  poller.start();
  logger.info("scrobbl started", { port: config.port });
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown startup error";
  console.error(message);
  process.exit(1);
});
