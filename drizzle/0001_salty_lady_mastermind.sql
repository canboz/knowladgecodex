CREATE TABLE "ai_note_generation" (
	"user_id" text PRIMARY KEY NOT NULL,
	"token" uuid NOT NULL,
	"next_allowed_at" timestamp with time zone NOT NULL
);
