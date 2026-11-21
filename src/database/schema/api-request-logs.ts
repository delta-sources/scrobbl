import { index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const apiRequestLogs = pgTable(
  "api_request_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    apiKey: text("api_key"),
    method: text("method"),
    status: integer("status").notNull(),
    errorCode: integer("error_code"),
    durationMs: integer("duration_ms"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("api_request_logs_api_key_idx").on(table.apiKey), index("api_request_logs_created_at_idx").on(table.createdAt)],
);
