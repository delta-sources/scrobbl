import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { AppDependencies } from "../../client/app.js";

const createUserSchema = z.object({
  username: z.string().min(3).max(64),
});

export function registerUserRoutes(app: FastifyInstance, deps: AppDependencies): void {
  app.post("/users", async (request, reply) => {
    const body = createUserSchema.parse(request.body);
    const user = await deps.userService.createUser({ username: body.username });
    const apiKey = await deps.apiKeyService.createApiKey(user.id, "Default API key");
    return reply.status(201).send({
      data: {
        id: user.id,
        username: user.username,
        apiKey: apiKey.apiKey,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      },
    });
  });
}
