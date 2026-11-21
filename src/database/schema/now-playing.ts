import { integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "./users.js";

export const nowPlaying = pgTable("now_playing", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  artist: text("artist").notNull(),
  track: text("track").notNull(),
  album: text("album"),
  durationMs: integer("duration_ms"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
