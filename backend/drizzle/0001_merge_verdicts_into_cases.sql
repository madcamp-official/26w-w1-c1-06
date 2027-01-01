DROP TABLE "verdicts" CASCADE;--> statement-breakpoint
ALTER TABLE "cases" ADD COLUMN "verdict_a" text NOT NULL;--> statement-breakpoint
ALTER TABLE "cases" ADD COLUMN "verdict_b" text NOT NULL;--> statement-breakpoint
DROP TYPE "public"."verdict_side";