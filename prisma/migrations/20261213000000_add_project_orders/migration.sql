-- Client project orders (Vantix Web)
--
-- The order id is a short, human-readable reference (VX-1001) allocated from a
-- database sequence rather than app code, so two simultaneous submissions can
-- never receive the same code.

CREATE SEQUENCE IF NOT EXISTS "project_order_code_seq" START WITH 1001;

DO $$
BEGIN
  CREATE TYPE "OrderStatus" AS ENUM ('NEW', 'REVIEWING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "project_orders" (
    "id"             TEXT NOT NULL,
    "clientName"     TEXT NOT NULL,
    "clientEmail"    TEXT NOT NULL,
    "clientPhone"    TEXT,
    "companyName"    TEXT,
    "serviceType"    TEXT NOT NULL,
    "budgetRange"    TEXT NOT NULL,
    "timeline"       TEXT NOT NULL,
    "projectDetails" TEXT NOT NULL,
    "status"         "OrderStatus" NOT NULL DEFAULT 'NEW',
    "adminNotes"     TEXT,
    "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_orders_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "project_orders_status_createdAt_idx" ON "project_orders"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "project_orders_createdAt_idx" ON "project_orders"("createdAt");
CREATE INDEX IF NOT EXISTS "project_orders_clientEmail_idx" ON "project_orders"("clientEmail");
