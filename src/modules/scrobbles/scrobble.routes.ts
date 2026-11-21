import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { createAuthPreHandler } from "../../client/auth.js";
import type { AppDependencies } from "../../client/app.js";

const listScrobblesSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  before: z.iso.datetime().optional(),
});

export function registerScrobbleRoutes(app: FastifyInstance, deps: AppDependencies): void {
  const authenticate = createAuthPreHandler(deps.userService);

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
}
