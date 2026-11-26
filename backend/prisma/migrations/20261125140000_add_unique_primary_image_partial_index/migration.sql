-- Create partial unique index to guarantee at most one primary image per vehicle
CREATE UNIQUE INDEX "unique_primary_image_per_vehicle" ON "VehicleImage"("vehicleId") WHERE "isPrimary" = true;
