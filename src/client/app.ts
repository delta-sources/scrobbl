import Fastify, { type FastifyInstance } from "fastify";
import type { AppConfig } from "./config.js";
import { createErrorHandler } from "./errors.js";
import type { Logger } from "../util/logger.js";
import type { ApiKeyService } from "../modules/api-keys/api-key.service.js";
import type { UserService } from "../modules/users/user.service.js";
import type { SpotifyService } from "../modules/spotify/spotify.service.js";
import type { ScrobbleService } from "../modules/scrobbles/scrobble.service.js";
import { registerUserRoutes } from "../modules/users/user.routes.js";
import { registerSpotifyRoutes } from "../modules/spotify/spotify.routes.js";
import { registerScrobbleRoutes } from "../modules/scrobbles/scrobble.routes.js";

export interface AppDependencies {
  config: AppConfig;
  logger: Logger;
  userService: UserService;
  apiKeyService: ApiKeyService;
  spotifyService: SpotifyService;
  scrobbleService: ScrobbleService;
}

export function buildApp(deps: AppDependencies): FastifyInstance {
  const app = Fastify({
    logger: false,
  });

  app.setErrorHandler(createErrorHandler(deps.logger));

  app.addHook("onRequest", async (request, reply) => {
    const origin = request.headers.origin;
    if (origin) {
      reply.header("Access-Control-Allow-Origin", origin);
      reply.header("Vary", "Origin");
      reply.header("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
      reply.header("Access-Control-Allow-Headers", "Authorization,Content-Type");
    }
    if (request.method === "OPTIONS") {
      return reply.status(204).send();
    }
  });

  app.get("/health", () => ({ data: { status: "ok" as const } }));

  registerUserRoutes(app, deps);
  registerSpotifyRoutes(app, deps);
  registerScrobbleRoutes(app, deps);

  return app;
}
