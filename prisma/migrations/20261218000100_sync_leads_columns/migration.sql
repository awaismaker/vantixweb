-- Bring the Prisma-mapped `leads` table in line with the columns the public
-- intake and admin detail page already read/write. Text mirrors the legacy
-- table's storage; Prisma's enum values are the same literals.
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "businessName" text;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "projectScope" text;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "talkingWebsite" boolean NOT NULL DEFAULT false;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "selectedPlan" text;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "planDuration" text;
