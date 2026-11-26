-- Drop redundant index (AdminUser_email_key already provides btree index on email)
DROP INDEX IF EXISTS "AdminUser_email_idx";

-- AlterTable: Add normalized filename column for O(1) media delivery lookups
ALTER TABLE "VehicleImage" ADD COLUMN IF NOT EXISTS "filename" TEXT;

-- Backfill filename for existing local media upload records
UPDATE "VehicleImage"
SET "filename" = SUBSTRING("url" FROM '([^/?#]+)(?:[?#].*)?$')
WHERE "url" LIKE '%/uploads/%' AND "filename" IS NULL;

-- Enable PostgreSQL pg_trgm extension for high-performance substring/trigram ILIKE matching
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Create Trigram GIN index for partial text search on vehicle model and trim
CREATE INDEX IF NOT EXISTS "Vehicle_model_trim_trgm_idx" ON "Vehicle" USING gin (model gin_trgm_ops, (coalesce("trim", '')) gin_trgm_ops);

-- Create composite index for dashboard and admin appointments filtering & sorting
CREATE INDEX IF NOT EXISTS "Appointment_status_appointmentDate_createdAt_idx" ON "Appointment"("status", "appointmentDate" ASC, "createdAt" ASC);

-- Create composite index for inquiry lifecycle status and recency sorting
CREATE INDEX IF NOT EXISTS "Inquiry_status_createdAt_idx" ON "Inquiry"("status", "createdAt" DESC);

-- Create composite index for public showroom catalog discovery (published + status + recency)
CREATE INDEX IF NOT EXISTS "Vehicle_isPublished_status_createdAt_idx" ON "Vehicle"("isPublished", "status", "createdAt" DESC);

-- Create index for vehicle recency sorting
CREATE INDEX IF NOT EXISTS "Vehicle_createdAt_idx" ON "Vehicle"("createdAt" DESC);

-- Create composite index for vehicle gallery image ordering (primary first, then sortOrder)
CREATE INDEX IF NOT EXISTS "VehicleImage_vehicleId_isPrimary_sortOrder_idx" ON "VehicleImage"("vehicleId", "isPrimary" DESC, "sortOrder" ASC);

-- Create index on normalized filename for direct indexed media delivery lookups
CREATE INDEX IF NOT EXISTS "VehicleImage_filename_idx" ON "VehicleImage"("filename");
