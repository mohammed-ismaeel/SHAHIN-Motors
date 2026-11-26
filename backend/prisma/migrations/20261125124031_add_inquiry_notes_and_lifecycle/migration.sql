-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "InquiryStatus" ADD VALUE 'IN_PROGRESS';
ALTER TYPE "InquiryStatus" ADD VALUE 'CLOSED';

-- AlterTable
ALTER TABLE "Inquiry" ADD COLUMN     "notes" TEXT;

-- CreateIndex
CREATE INDEX "Inquiry_createdAt_idx" ON "Inquiry"("createdAt");
