import type { FastifyRequest } from "fastify";
import { AppError } from "../util/errors.js";
import type { UserService } from "../modules/users/user.service.js";

export function createAuthPreHandler(userService: UserService) {
  return async (request: FastifyRequest): Promise<void> => {
    const header = request.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new AppError("Missing API key", 401, "UNAUTHORIZED");
    }
    const apiKey = header.slice("Bearer ".length).trim();
    if (!apiKey) {
      throw new AppError("Missing API key", 401, "UNAUTHORIZED");
    }
    request.user = await userService.authenticateApiKey(apiKey);
  };
}
