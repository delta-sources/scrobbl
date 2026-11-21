import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { getEnv } from "../env";

const globalForDb = globalThis as unknown as { pool?: Pool; db?: ReturnType<typeof drizzle<typeof schema>> };

function createDb() {
  const env = getEnv();
  const pool = globalForDb.pool ?? new Pool({ connectionString: env.DATABASE_URL });
  const db = globalForDb.db ?? drizzle(pool, { schema });
  if (process.env.NODE_ENV !== "production") {
    globalForDb.pool = pool;
    globalForDb.db = db;
  }
  return { pool, db };
}

export const { db } = createDb();
export { schema };
