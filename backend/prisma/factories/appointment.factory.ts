import { Prisma, AppointmentType, AppointmentStatus } from '@prisma/client';

export interface AppointmentFactoryOptions {
  id?: string;
  vehicleId?: string | null;
  customerName: string;
  email: string;
  phone: string;
  type?: AppointmentType;
  appointmentDate: Date;
  timeSlot: string;
  notes?: string | null;
  internalNotes?: string | null;
  status?: AppointmentStatus;
  createdAt?: Date;
}

export function buildAppointmentData(
  options: AppointmentFactoryOptions,
  overrides?: Partial<Prisma.AppointmentUncheckedCreateInput>,
): Prisma.AppointmentUncheckedCreateInput {
  return {
    ...(options.id ? { id: options.id } : {}),
    vehicleId: options.vehicleId ?? null,
    customerName: options.customerName,
    email: options.email.trim().toLowerCase(),
    phone: options.phone.trim(),
    type: options.type ?? AppointmentType.TEST_DRIVE,
    appointmentDate: options.appointmentDate,
    timeSlot: options.timeSlot,
    notes: options.notes ?? null,
    internalNotes: options.internalNotes ?? null,
    status: options.status ?? AppointmentStatus.REQUESTED,
    ...(options.createdAt ? { createdAt: options.createdAt } : {}),
    ...overrides,
  };
}
