-- AlterTable
ALTER TABLE "Appointment" ADD COLUMN     "internalNotes" TEXT;

-- CreateIndex
CREATE INDEX "Appointment_appointmentDate_idx" ON "Appointment"("appointmentDate");

-- CreateIndex
CREATE INDEX "Appointment_createdAt_idx" ON "Appointment"("createdAt");
