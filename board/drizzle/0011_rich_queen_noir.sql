CREATE TABLE "board"."albums" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"category" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"cover_image_id" integer,
	"album_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "board"."images" ADD COLUMN "album_id" integer;--> statement-breakpoint
ALTER TABLE "board"."albums" ADD CONSTRAINT "albums_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "board"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "albums_user_idx" ON "board"."albums" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "albums_cat_idx" ON "board"."albums" USING btree ("category","created_at");--> statement-breakpoint
ALTER TABLE "board"."images" ADD CONSTRAINT "images_album_id_albums_id_fk" FOREIGN KEY ("album_id") REFERENCES "board"."albums"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- Backfill: group existing gallery photos into one album per owner + category + status (organizer portfolio photos stay album-less).
INSERT INTO "board"."albums" ("user_id", "title", "category", "status", "featured", "album_url", "created_at")
SELECT i."user_id",
  u."display_name" || ' · ' || CASE i."category" WHEN 'wedding' THEN 'งานแต่ง' WHEN 'prewedding' THEN 'พรีเวดดิ้ง' WHEN 'ordination' THEN 'งานบวช' WHEN 'graduation' THEN 'รับปริญญา' WHEN 'portrait' THEN 'พอร์ตเทรต' ELSE 'อื่น ๆ' END,
  i."category", i."status", bool_or(i."featured"), max(i."album_url"), min(i."created_at")
FROM "board"."images" i JOIN "board"."users" u ON u."id" = i."user_id"
WHERE i."organizer_id" IS NULL
GROUP BY i."user_id", u."display_name", i."category", i."status";--> statement-breakpoint
UPDATE "board"."images" i SET "album_id" = a."id" FROM "board"."albums" a
WHERE i."organizer_id" IS NULL AND i."album_id" IS NULL AND a."user_id" = i."user_id" AND a."category" = i."category" AND a."status" = i."status";--> statement-breakpoint
UPDATE "board"."albums" a SET "cover_image_id" = (SELECT min(i."id") FROM "board"."images" i WHERE i."album_id" = a."id");
