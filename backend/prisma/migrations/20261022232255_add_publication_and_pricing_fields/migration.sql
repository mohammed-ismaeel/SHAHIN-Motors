-- DropIndex
DROP INDEX "Vehicle_isFeatured_idx";

-- DropIndex
DROP INDEX "Vehicle_status_idx";

-- AlterTable
ALTER TABLE "Vehicle" ADD COLUMN     "isPriceOnRequest" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isPublished" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "price" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Vehicle_isPublished_status_idx" ON "Vehicle"("isPublished", "status");

-- CreateIndex
CREATE INDEX "Vehicle_isPublished_isFeatured_idx" ON "Vehicle"("isPublished", "isFeatured");
