CREATE TYPE "board"."organizer_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TABLE "board"."organizers" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"bio" text DEFAULT '' NOT NULL,
	"province" text DEFAULT '' NOT NULL,
	"event_types" text[] DEFAULT '{}' NOT NULL,
	"price_min" integer,
	"price_max" integer,
	"line_url" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"facebook_url" text DEFAULT '' NOT NULL,
	"instagram_url" text DEFAULT '' NOT NULL,
	"status" "board"."organizer_status" DEFAULT 'pending' NOT NULL,
	"reject_reason" text DEFAULT '' NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"rights_confirmed_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "board"."images" ADD COLUMN "organizer_id" integer;--> statement-breakpoint
ALTER TABLE "board"."organizers" ADD CONSTRAINT "organizers_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "board"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "organizers_slug_idx" ON "board"."organizers" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "organizers_owner_idx" ON "board"."organizers" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "organizers_status_idx" ON "board"."organizers" USING btree ("status");--> statement-breakpoint
ALTER TABLE "board"."images" ADD CONSTRAINT "images_organizer_id_organizers_id_fk" FOREIGN KEY ("organizer_id") REFERENCES "board"."organizers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "images_org_idx" ON "board"."images" USING btree ("organizer_id");