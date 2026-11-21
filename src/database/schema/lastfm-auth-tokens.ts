import { boolean, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "./users.js";

export const lastfmAuthTokens = pgTable(
  "lastfm_auth_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    token: text("token").notNull().unique(),
    apiKey: text("api_key").notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    authorized: boolean("authorized").notNull().default(false),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("lastfm_auth_tokens_api_key_idx").on(table.apiKey)],
);
