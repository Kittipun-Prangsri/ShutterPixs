ALTER TABLE "board"."images" ADD COLUMN "external_url" text;--> statement-breakpoint
ALTER TABLE "board"."images" ADD COLUMN "album_url" text;--> statement-breakpoint
CREATE UNIQUE INDEX "images_external_uq" ON "board"."images" USING btree ("external_url");