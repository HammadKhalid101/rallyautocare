ALTER TABLE "charges" ADD COLUMN "refunded_cents" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "charges" ADD COLUMN "payment_failed" boolean DEFAULT false NOT NULL;