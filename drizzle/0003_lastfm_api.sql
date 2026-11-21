CREATE TABLE IF NOT EXISTS "developer_apps" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "name" text NOT NULL,
  "description" text,
  "callback_url" text,
  "icon_url" text,
  "api_key" text NOT NULL,
  "shared_secret" text NOT NULL,
  "suspended" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "developer_apps_api_key_unique" UNIQUE("api_key")
);

CREATE TABLE IF NOT EXISTS "lastfm_auth_tokens" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "token" text NOT NULL,
  "api_key" text NOT NULL,
  "user_id" uuid,
  "authorized" boolean DEFAULT false NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "lastfm_auth_tokens_token_unique" UNIQUE("token")
);

CREATE TABLE IF NOT EXISTS "lastfm_sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "session_key" text NOT NULL,
  "user_id" uuid NOT NULL,
  "api_key" text NOT NULL,
  "subscriber" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "last_used_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "lastfm_sessions_session_key_unique" UNIQUE("session_key")
);

CREATE TABLE IF NOT EXISTS "now_playing" (
  "user_id" uuid PRIMARY KEY NOT NULL,
  "artist" text NOT NULL,
  "track" text NOT NULL,
  "album" text,
  "duration_ms" integer,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "api_request_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "api_key" text,
  "method" text,
  "status" integer NOT NULL,
  "error_code" integer,
  "duration_ms" integer,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

DO $$ BEGIN
 ALTER TABLE "developer_apps" ADD CONSTRAINT "developer_apps_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
 ALTER TABLE "lastfm_auth_tokens" ADD CONSTRAINT "lastfm_auth_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
 ALTER TABLE "lastfm_sessions" ADD CONSTRAINT "lastfm_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
 ALTER TABLE "now_playing" ADD CONSTRAINT "now_playing_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE INDEX IF NOT EXISTS "developer_apps_user_id_idx" ON "developer_apps" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "lastfm_auth_tokens_api_key_idx" ON "lastfm_auth_tokens" USING btree ("api_key");
CREATE INDEX IF NOT EXISTS "lastfm_sessions_user_id_idx" ON "lastfm_sessions" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "lastfm_sessions_api_key_idx" ON "lastfm_sessions" USING btree ("api_key");
CREATE INDEX IF NOT EXISTS "api_request_logs_api_key_idx" ON "api_request_logs" USING btree ("api_key");
CREATE INDEX IF NOT EXISTS "api_request_logs_created_at_idx" ON "api_request_logs" USING btree ("created_at");
