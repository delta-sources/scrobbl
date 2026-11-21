import { index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { tracks } from "./tracks.js";
import { users } from "./users.js";

export const scrobbles = pgTable(
  "scrobbles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    trackId: uuid("track_id")
      .notNull()
      .references(() => tracks.id, { onDelete: "restrict" }),
    playedAt: timestamp("played_at", { withTimezone: true }).notNull(),
    source: text("source").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("scrobbles_user_track_played_unique").on(table.userId, table.trackId, table.playedAt),
    index("scrobbles_user_played_at_idx").on(table.userId, table.playedAt),
  ],
);
