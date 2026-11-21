import { createHash, randomBytes } from "node:crypto";
import { AppError, isUniqueViolation } from "../../util/errors.js";
import type { UserRepository } from "../users/user.repository.js";
import type { ApiKeyRepository } from "./api-key.repository.js";
import type { ApiKeyRecord, CreatedApiKey } from "./api-key.types.js";

function hashApiKey(apiKey: string): string {
  return createHash("sha256").update(apiKey).digest("hex");
}

function generateApiKey(): string {
  return `scb_${randomBytes(32).toString("base64url")}`;
}

export class ApiKeyService {
  constructor(
    private readonly apiKeyRepository: ApiKeyRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async createApiKey(userId: string, name: string): Promise<CreatedApiKey> {
    const trimmedName = name.trim();
    if (trimmedName.length < 1 || trimmedName.length > 80) {
      throw new AppError("API key name must be between 1 and 80 characters", 400, "INVALID_API_KEY_NAME");
    }
    const apiKey = generateApiKey();
    const keyHash = hashApiKey(apiKey);
    const keyPrefix = apiKey.slice(0, 12);

    try {
      const record = await this.apiKeyRepository.create({
        userId,
        name: trimmedName,
        keyHash,
        keyPrefix,
      });
      return { ...record, apiKey };
    } catch (error) {
      if (isUniqueViolation(error, "api_keys_key_hash_unique")) {
        throw new AppError("Failed to generate unique API key", 500, "API_KEY_GENERATION_FAILED");
      }
      throw error;
    }
  }

  async listApiKeys(userId: string): Promise<ApiKeyRecord[]> {
    return this.apiKeyRepository.listByUserId(userId);
  }

  async revokeApiKey(userId: string, id: string): Promise<void> {
    const revoked = await this.apiKeyRepository.revoke(userId, id);
    if (!revoked) {
      throw new AppError("API key not found", 404, "API_KEY_NOT_FOUND");
    }
  }

  async authenticateApiKey(apiKey: string): Promise<{ id: string; username: string }> {
    const keyHash = hashApiKey(apiKey);
    const record = await this.apiKeyRepository.findActiveByHash(keyHash);
    if (!record) {
      throw new AppError("Invalid API key", 401, "UNAUTHORIZED");
    }
    const user = await this.userRepository.findById(record.userId);
    if (!user) {
      throw new AppError("Invalid API key", 401, "UNAUTHORIZED");
    }
    void this.apiKeyRepository.touchLastUsed(record.id).catch(() => undefined);
    return { id: user.id, username: user.username };
  }
}
