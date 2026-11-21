import { sql } from "drizzle-orm";
import { check, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const tracks = pgTable(
  "tracks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    spotifyTrackId: text("spotify_track_id").unique(),
    name: text("name").notNull(),
    albumName: text("album_name").notNull(),
    albumArtist: text("album_artist").notNull(),
    artists: text("artists").array().notNull(),
    durationMs: integer("duration_ms").notNull(),
    albumImageUrl: text("album_image_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check("tracks_duration_ms_positive", sql`${table.durationMs} > 0`)],
);
