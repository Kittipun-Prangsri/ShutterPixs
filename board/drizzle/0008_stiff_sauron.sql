CREATE TABLE "board"."invitation_rsvps" (
	"id" serial PRIMARY KEY NOT NULL,
	"invitation_id" integer NOT NULL,
	"name" text NOT NULL,
	"attending" boolean NOT NULL,
	"guests" integer DEFAULT 1 NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "board"."invitations" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"groom" text NOT NULL,
	"bride" text NOT NULL,
	"event_date" text NOT NULL,
	"event_time" text DEFAULT '' NOT NULL,
	"venue" text NOT NULL,
	"map_url" text DEFAULT '' NOT NULL,
	"message" text DEFAULT '' NOT NULL,
	"theme" text DEFAULT 'rose' NOT NULL,
	"rsvp_open" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invitations_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "board"."invitation_rsvps" ADD CONSTRAINT "invitation_rsvps_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "board"."invitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "board"."invitations" ADD CONSTRAINT "invitations_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "board"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "rsvps_inv_idx" ON "board"."invitation_rsvps" USING btree ("invitation_id");--> statement-breakpoint
CREATE INDEX "invitations_owner_idx" ON "board"."invitations" USING btree ("owner_id");