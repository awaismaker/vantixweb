-- Add the domain registration term alongside the hosting duration on project
-- orders submitted from /start-project. Nullable so orders placed before this
-- change (and legacy rows) keep their original values and display "—".
ALTER TABLE "project_orders" ADD COLUMN IF NOT EXISTS "domainDuration" text;
