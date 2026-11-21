import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { createAuthPreHandler } from "../../client/auth.js";
import type { AppDependencies } from "../../client/app.js";

const listScrobblesSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  before: z.iso.datetime().optional(),
});

const submitScrobbleSchema = z.object({
  source: z.string().trim().min(1).max(64),
  provider: z.string().trim().min(1).max(64).optional(),
  track: z.object({
    name: z.string().trim().min(1).max(500),
    artists: z.array(z.string().trim().min(1).max(200)).min(1).max(20),
    albumName: z.string().trim().min(1).max(500),
    albumArtist: z.string().trim().min(1).max(200).optional(),
    durationMs: z.number().int().positive().max(86_400_000),
    artworkUrl: z.url().max(2000).optional().nullable(),
    providerTrackId: z.string().trim().min(1).max(500).optional(),
    spotifyTrackId: z.string().trim().min(1).max(200).optional(),
  }),
  playedAt: z.iso.datetime(),
  listenedMs: z.number().int().min(0).max(86_400_000),
});

export function registerScrobbleRoutes(app: FastifyInstance, deps: AppDependencies): void {
  const authenticate = createAuthPreHandler(deps.apiKeyService);

  app.get("/scrobbles", { preHandler: authenticate }, async (request, reply) => {
    const user = request.user;
    if (!user) {
      return reply.status(401).send({ error: { code: "UNAUTHORIZED", message: "Unauthorized" } });
    }
    const query = listScrobblesSchema.parse(request.query);
    const scrobbles = await deps.scrobbleService.listScrobbles(user.id, {
      limit: query.limit,
      ...(query.before ? { before: new Date(query.before) } : {}),
    });
    return reply.send({ data: scrobbles });
  });

  app.post("/scrobbles", { preHandler: authenticate }, async (request, reply) => {
    const user = request.user;
    if (!user) {
      return reply.status(401).send({ error: { code: "UNAUTHORIZED", message: "Unauthorized" } });
    }

    const body = submitScrobbleSchema.parse(request.body);
    const provider = body.provider ?? body.source;
    const providerTrackId = body.track.providerTrackId ?? body.track.spotifyTrackId;
    const albumArtist = body.track.albumArtist ?? body.track.artists[0] ?? "Unknown Artist";

    const result = await deps.scrobbleService.submit(
      {
        userId: user.id,
        source: body.source,
        playedAt: new Date(body.playedAt),
        track: {
          name: body.track.name,
          artists: body.track.artists,
          albumName: body.track.albumName,
          albumArtist,
          durationMs: body.track.durationMs,
          albumImageUrl: body.track.artworkUrl ?? null,
          spotifyTrackId: body.track.spotifyTrackId ?? null,
          provider,
          ...(providerTrackId ? { providerTrackId } : {}),
        },
      },
      body.listenedMs,
    );

    if (!result.qualified) {
      return reply.status(202).send({
        data: null,
        qualified: false,
        created: false,
        reason: "Track did not meet scrobble qualification threshold",
      });
    }

    if (!result.created) {
      return reply.status(200).send({
        data: result.scrobble ?? null,
        qualified: true,
        created: false,
        reason: "Duplicate scrobble",
      });
    }

    return reply.status(201).send({
      data: result.scrobble,
      qualified: true,
      created: true,
    });
  });
}
