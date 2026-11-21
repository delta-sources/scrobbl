import { AppError, isUniqueViolation } from "../../util/errors.js";
import type { UserRepository } from "./user.repository.js";

export interface CreateUserInput {
  username: string;
  passwordHash?: string | null;
}

export interface UserRecord {
  id: string;
  username: string;
  passwordHash: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    const username = input.username.trim();
    if (username.length < 3 || username.length > 64) {
      throw new AppError("Username must be between 3 and 64 characters", 400, "INVALID_USERNAME");
    }

    try {
      return await this.userRepository.create({
        username,
        passwordHash: input.passwordHash ?? null,
      });
    } catch (error) {
      if (isUniqueViolation(error, "users_username_unique")) {
        throw new AppError("Username already exists", 409, "USERNAME_TAKEN");
      }
      throw error;
    }
  }

  async getUserById(id: string): Promise<UserRecord> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new AppError("User not found", 404, "USER_NOT_FOUND");
    }
    return user;
  }

  async getUserByUsername(username: string): Promise<UserRecord | undefined> {
    return this.userRepository.findByUsername(username.trim());
  }
}
