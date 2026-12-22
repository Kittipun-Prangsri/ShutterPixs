CREATE TABLE "board"."wedding_plans" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "board"."wedding_plans" ADD CONSTRAINT "wedding_plans_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "board"."users"("id") ON DELETE cascade ON UPDATE no action;