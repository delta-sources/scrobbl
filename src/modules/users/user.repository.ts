import { eq } from "drizzle-orm";
import type { Database } from "../../database/client.js";
import { users } from "../../database/schema/users.js";

export interface UserRow {
  id: string;
  username: string;
  passwordHash: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSelection = {
  id: users.id,
  username: users.username,
  passwordHash: users.passwordHash,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

export class UserRepository {
  constructor(private readonly db: Database) {}

  async create(values: { username: string; passwordHash: string | null }): Promise<UserRow> {
    const [row] = await this.db.insert(users).values(values).returning(userSelection);
    if (!row) {
      throw new Error("Failed to create user");
    }
    return row;
  }

  async findById(id: string): Promise<UserRow | undefined> {
    const [row] = await this.db.select(userSelection).from(users).where(eq(users.id, id)).limit(1);
    return row;
  }

  async findByUsername(username: string): Promise<UserRow | undefined> {
    const [row] = await this.db.select(userSelection).from(users).where(eq(users.username, username)).limit(1);
    return row;
  }

  async updateUsername(id: string, username: string): Promise<UserRow | undefined> {
    const [row] = await this.db
      .update(users)
      .set({ username, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning(userSelection);
    return row;
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<UserRow | undefined> {
    const [row] = await this.db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning(userSelection);
    return row;
  }

  async deleteById(id: string): Promise<boolean> {
    const [row] = await this.db.delete(users).where(eq(users.id, id)).returning({ id: users.id });
    return Boolean(row);
  }
}
