-- AlterTable
ALTER TABLE "VehicleImage" ADD COLUMN     "fileSize" INTEGER,
ADD COLUMN     "height" INTEGER,
ADD COLUMN     "mimeType" TEXT,
ADD COLUMN     "variants" JSONB,
ADD COLUMN     "width" INTEGER;
