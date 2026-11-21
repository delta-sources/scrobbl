ALTER TABLE "tracks" ALTER COLUMN "spotify_track_id" DROP NOT NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "track_provider_ids" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "track_id" uuid NOT NULL,
  "provider" text NOT NULL,
  "provider_track_id" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "track_provider_ids" ADD CONSTRAINT "track_provider_ids_track_id_tracks_id_fk" FOREIGN KEY ("track_id") REFERENCES "public"."tracks"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "track_provider_ids_provider_track_unique" ON "track_provider_ids" USING btree ("provider","provider_track_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "track_provider_ids_track_id_idx" ON "track_provider_ids" USING btree ("track_id");
--> statement-breakpoint
INSERT INTO "track_provider_ids" ("track_id", "provider", "provider_track_id")
SELECT "id", 'spotify', "spotify_track_id"
FROM "tracks"
WHERE "spotify_track_id" IS NOT NULL
ON CONFLICT ("provider", "provider_track_id") DO NOTHING;
