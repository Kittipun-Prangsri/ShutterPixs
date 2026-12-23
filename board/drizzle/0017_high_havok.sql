ALTER TABLE "board"."packages" ADD COLUMN "custom" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "board"."packages" ADD COLUMN "label" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "board"."packages" ADD COLUMN "time_text" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "board"."packages" ADD COLUMN "hours_text" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "board"."packages" ADD COLUMN "blurb" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "board"."packages" ADD COLUMN "bullets" text DEFAULT '' NOT NULL;