CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "trees" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_name_enc" "bytea" NOT NULL,
	"owner_key_hash" text NOT NULL,
	"unlock_at" timestamp with time zone NOT NULL,
	"lang" text DEFAULT 'en' NOT NULL,
	"occasion" text DEFAULT 'navidad' NOT NULL,
	"look" jsonb NOT NULL,
	"music" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "gifts" (
	"tree_id" text NOT NULL,
	"id" text NOT NULL,
	"from_name_enc" "bytea",
	"signed" boolean DEFAULT true NOT NULL,
	"message_enc" "bytea" NOT NULL,
	"shape" text NOT NULL,
	"material" text NOT NULL,
	"color" text NOT NULL,
	"ribbon" text NOT NULL,
	"token_hash" text NOT NULL,
	"opened" boolean DEFAULT false NOT NULL,
	"thanks_enc" "bytea",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gifts_tree_id_id_pk" PRIMARY KEY("tree_id","id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "music_tracks" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"artist" text,
	"file_name" text NOT NULL,
	"file_hash" text NOT NULL,
	"uploadthing_key" text NOT NULL,
	"url" text NOT NULL,
	"mime_type" text DEFAULT 'audio/mp4' NOT NULL,
	"size_bytes" integer DEFAULT 0 NOT NULL,
	"duration_seconds" numeric,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "music_tracks_file_hash_unique" UNIQUE("file_hash"),
	CONSTRAINT "music_tracks_uploadthing_key_unique" UNIQUE("uploadthing_key")
);
--> statement-breakpoint
DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1 FROM pg_constraint WHERE conname = 'gifts_tree_id_trees_id_fk'
	) THEN
		ALTER TABLE "gifts" ADD CONSTRAINT "gifts_tree_id_trees_id_fk" FOREIGN KEY ("tree_id") REFERENCES "public"."trees"("id") ON DELETE cascade ON UPDATE no action;
	END IF;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "gifts_tree_created_idx" ON "gifts" USING btree ("tree_id","created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "music_tracks_order_idx" ON "music_tracks" USING btree ("active","sort_order","created_at");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "music_tracks_file_hash_idx" ON "music_tracks" USING btree ("file_hash");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "music_tracks_title_trgm_idx" ON "music_tracks" USING gin (lower("title") gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "music_tracks_artist_trgm_idx" ON "music_tracks" USING gin (lower(coalesce("artist", '')) gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "trees_created_idx" ON "trees" USING btree ("created_at" DESC NULLS LAST);
