CREATE TABLE "knowledge_bases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "knowledge_bases_user_id_not_blank" CHECK ("knowledge_bases"."user_id" ~ '[^[:space:]]'),
	CONSTRAINT "knowledge_bases_title_not_blank" CHECK ("knowledge_bases"."title" ~ '[^[:space:]]')
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"knowledge_base_id" uuid NOT NULL,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notes_question_not_blank" CHECK ("notes"."question" ~ '[^[:space:]]'),
	CONSTRAINT "notes_answer_not_blank" CHECK ("notes"."answer" ~ '[^[:space:]]')
);
--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_knowledge_base_id_knowledge_bases_id_fk" FOREIGN KEY ("knowledge_base_id") REFERENCES "public"."knowledge_bases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "knowledge_bases_user_id_created_at_idx" ON "knowledge_bases" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "notes_knowledge_base_id_created_at_idx" ON "notes" USING btree ("knowledge_base_id","created_at" DESC NULLS LAST);