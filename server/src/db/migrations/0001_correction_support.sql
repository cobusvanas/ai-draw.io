-- Add 'correction' to generation_status enum
ALTER TYPE "public"."generation_status" ADD VALUE IF NOT EXISTS 'correction';--> statement-breakpoint

-- Add parent_job_id self-referencing column to generation_jobs
ALTER TABLE "generation_jobs"
  ADD COLUMN IF NOT EXISTS "parent_job_id" uuid;--> statement-breakpoint

DO $$ BEGIN
  ALTER TABLE "generation_jobs"
    ADD CONSTRAINT "generation_jobs_parent_job_id_fk"
    FOREIGN KEY ("parent_job_id")
    REFERENCES "public"."generation_jobs"("id")
    ON DELETE SET NULL ON UPDATE NO ACTION;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
