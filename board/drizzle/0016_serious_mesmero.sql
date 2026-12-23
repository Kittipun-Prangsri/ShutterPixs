ALTER TABLE "board"."bookings" ADD COLUMN "host_name" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "board"."bookings" ADD COLUMN "event_name" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "board"."bookings" ADD COLUMN "event_time" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "board"."bookings" ADD COLUMN "venue" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "board"."bookings" ADD COLUMN "quote_no" text;--> statement-breakpoint
ALTER TABLE "board"."bookings" ADD COLUMN "quote_date" text;--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_quote_no_idx" ON "board"."bookings" USING btree ("quote_no");