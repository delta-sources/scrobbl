import { index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "./users.js";

export const lastfmSessions = pgTable(
  "lastfm_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionKey: text("session_key").notNull().unique(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    apiKey: text("api_key").notNull(),
    subscriber: integer("subscriber").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("lastfm_sessions_user_id_idx").on(table.userId), index("lastfm_sessions_api_key_idx").on(table.apiKey)],
);
