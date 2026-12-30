-- Replace the dollar budget range on the public intake with an explicit plan
-- tier and hosting/billing duration. The old column stays in place (nullable)
-- so orders created before this change keep their original value and the
-- admin drawer can still show it.
ALTER TABLE "project_orders" ADD COLUMN IF NOT EXISTS "plan" text;
ALTER TABLE "project_orders" ADD COLUMN IF NOT EXISTS "planDuration" text;
ALTER TABLE "project_orders" ALTER COLUMN "budgetRange" DROP NOT NULL;

-- The legacy "Lead" table backs the admin lead detail page. It predates the
-- assignee relation, so add the column the detail page and assignment control
-- already expect. Existing rows default to unassigned.
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "assignedToId" text;
CREATE INDEX IF NOT EXISTS "Lead_assignedToId_idx" ON "Lead" ("assignedToId");
