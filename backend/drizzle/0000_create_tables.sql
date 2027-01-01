CREATE TYPE "public"."case_category" AS ENUM('LOVE', 'FRIEND', 'WORK', 'FAMILY');--> statement-breakpoint
CREATE TYPE "public"."case_status" AS ENUM('OPEN', 'CLOSED', 'DEFERRED');--> statement-breakpoint
CREATE TYPE "public"."draft_status" AS ENUM('NEED_MORE', 'READY');--> statement-breakpoint
CREATE TYPE "public"."verdict_side" AS ENUM('A', 'B');--> statement-breakpoint
CREATE TYPE "public"."vote_choice" AS ENUM('A', 'B', 'NEITHER');--> statement-breakpoint
CREATE TABLE "case_drafts" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "case_drafts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"author_id" integer NOT NULL,
	"category" "case_category" NOT NULL,
	"title" varchar(40) NOT NULL,
	"body" varchar(1400) NOT NULL,
	"option_a" varchar(40),
	"option_b" varchar(40),
	"option_a_by_ai" boolean DEFAULT false NOT NULL,
	"option_b_by_ai" boolean DEFAULT false NOT NULL,
	"status" "draft_status" NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "case_drafts_author_id_unique" UNIQUE("author_id"),
	CONSTRAINT "draft_ready_has_options" CHECK ("case_drafts"."status" = 'NEED_MORE' OR ("case_drafts"."option_a" IS NOT NULL AND "case_drafts"."option_b" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "cases" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "cases_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"author_id" integer NOT NULL,
	"category" "case_category" NOT NULL,
	"title" varchar(40) NOT NULL,
	"body" varchar(1400) NOT NULL,
	"option_a" varchar(40) NOT NULL,
	"option_b" varchar(40) NOT NULL,
	"status" "case_status" DEFAULT 'OPEN' NOT NULL,
	"result" "vote_choice",
	"decision" varchar(40),
	"votes_a" integer DEFAULT 0 NOT NULL,
	"votes_b" integer DEFAULT 0 NOT NULL,
	"votes_neither" integer DEFAULT 0 NOT NULL,
	"vote_count" integer GENERATED ALWAYS AS ("cases"."votes_a" + "cases"."votes_b" + "cases"."votes_neither") STORED NOT NULL,
	"extended" boolean DEFAULT false NOT NULL,
	"closes_at" timestamp with time zone DEFAULT now() + interval '24 hours' NOT NULL,
	"featured_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cases_featured_on_unique" UNIQUE("featured_on"),
	CONSTRAINT "case_result_only_closed" CHECK (("cases"."status" = 'CLOSED') = ("cases"."result" IS NOT NULL)),
	CONSTRAINT "case_decision_only_closed" CHECK (("cases"."status" = 'CLOSED') = ("cases"."decision" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "comments" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "comments_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"case_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"body" varchar(300) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "users_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"google_sub" text NOT NULL,
	"nickname" varchar(20) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_google_sub_unique" UNIQUE("google_sub")
);
--> statement-breakpoint
CREATE TABLE "verdicts" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "verdicts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"case_id" integer NOT NULL,
	"side" "verdict_side" NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "verdicts_case_side_key" UNIQUE("case_id","side")
);
--> statement-breakpoint
CREATE TABLE "votes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "votes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"case_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"choice" "vote_choice" NOT NULL,
	"opinion" varchar(300),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "votes_case_user_key" UNIQUE("case_id","user_id"),
	CONSTRAINT "vote_opinion_only_neither" CHECK (("votes"."choice" = 'NEITHER') = ("votes"."opinion" IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "case_drafts" ADD CONSTRAINT "case_drafts_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cases" ADD CONSTRAINT "cases_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verdicts" ADD CONSTRAINT "verdicts_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cases_status_votes_idx" ON "cases" USING btree ("status","vote_count" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "cases_author_idx" ON "cases" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "comments_case_idx" ON "comments" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "votes_user_idx" ON "votes" USING btree ("user_id");