ALTER TABLE "board"."images" ADD COLUMN "status" text DEFAULT 'approved' NOT NULL;--> statement-breakpoint
ALTER TABLE "board"."images" ADD COLUMN "featured" boolean DEFAULT false NOT NULL;