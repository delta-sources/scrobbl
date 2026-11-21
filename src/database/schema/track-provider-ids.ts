import { index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { tracks } from "./tracks.js";

export const trackProviderIds = pgTable(
  "track_provider_ids",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    trackId: uuid("track_id")
      .notNull()
      .references(() => tracks.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    providerTrackId: text("provider_track_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("track_provider_ids_provider_track_unique").on(table.provider, table.providerTrackId),
    index("track_provider_ids_track_id_idx").on(table.trackId),
  ],
);
