import { eq } from "drizzle-orm";
import type { Database } from "../../database/client.js";
import { users } from "../../database/schema/users.js";

export interface UserRow {
  id: string;
  username: string;
  apiKeyHash: string;
  createdAt: Date;
  updatedAt: Date;
}

export class UserRepository {
  constructor(private readonly db: Database) {}

  async create(values: { username: string; apiKeyHash: string }): Promise<UserRow> {
    const [row] = await this.db
      .insert(users)
      .values(values)
      .returning({
        id: users.id,
        username: users.username,
        apiKeyHash: users.apiKeyHash,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      });
    if (!row) {
      throw new Error("Failed to create user");
    }
    return row;
  }

  async findById(id: string): Promise<UserRow | undefined> {
    const [row] = await this.db
      .select({
        id: users.id,
        username: users.username,
        apiKeyHash: users.apiKeyHash,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return row;
  }

  async findByApiKeyHash(apiKeyHash: string): Promise<UserRow | undefined> {
    const [row] = await this.db
      .select({
        id: users.id,
        username: users.username,
        apiKeyHash: users.apiKeyHash,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.apiKeyHash, apiKeyHash))
      .limit(1);
    return row;
  }
}
