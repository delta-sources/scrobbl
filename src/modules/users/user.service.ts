import { createHash, randomBytes } from "node:crypto";
import { AppError, isUniqueViolation } from "../../util/errors.js";
import type { CreateUserInput, CreatedUser } from "./user.types.js";
import type { UserRepository } from "./user.repository.js";

function hashApiKey(apiKey: string): string {
  return createHash("sha256").update(apiKey).digest("hex");
}

function generateApiKey(): string {
  return `scb_${randomBytes(32).toString("base64url")}`;
}

export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async createUser(input: CreateUserInput): Promise<CreatedUser> {
    const username = input.username.trim();
    if (username.length < 3 || username.length > 64) {
      throw new AppError("Username must be between 3 and 64 characters", 400, "INVALID_USERNAME");
    }

    const apiKey = generateApiKey();
    const apiKeyHash = hashApiKey(apiKey);
    try {
      const user = await this.userRepository.create({ username, apiKeyHash });
      return {
        id: user.id,
        username: user.username,
        apiKey,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };
    } catch (error) {
      if (isUniqueViolation(error, "users_username_unique")) {
        throw new AppError("Username already exists", 409, "USERNAME_TAKEN");
      }
      if (isUniqueViolation(error, "users_api_key_hash_unique")) {
        throw new AppError("Failed to generate unique API key", 500, "API_KEY_GENERATION_FAILED");
      }
      throw error;
    }
  }

  async authenticateApiKey(apiKey: string): Promise<{ id: string; username: string }> {
    const apiKeyHash = hashApiKey(apiKey);
    const user = await this.userRepository.findByApiKeyHash(apiKeyHash);
    if (!user) {
      throw new AppError("Invalid API key", 401, "UNAUTHORIZED");
    }
    return { id: user.id, username: user.username };
  }

  async getUserById(id: string): Promise<{ id: string; username: string; createdAt: Date; updatedAt: Date }> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new AppError("User not found", 404, "USER_NOT_FOUND");
    }
    return {
      id: user.id,
      username: user.username,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
