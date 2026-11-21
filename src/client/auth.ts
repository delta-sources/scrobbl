import type { FastifyRequest } from "fastify";
import { AppError } from "../util/errors.js";
import type { ApiKeyService } from "../modules/api-keys/api-key.service.js";

export function createAuthPreHandler(apiKeyService: ApiKeyService) {
  return async (request: FastifyRequest): Promise<void> => {
    const header = request.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new AppError("Missing API key", 401, "UNAUTHORIZED");
    }
    const apiKey = header.slice("Bearer ".length).trim();
    if (!apiKey) {
      throw new AppError("Missing API key", 401, "UNAUTHORIZED");
    }
    request.user = await apiKeyService.authenticateApiKey(apiKey);
  };
}
