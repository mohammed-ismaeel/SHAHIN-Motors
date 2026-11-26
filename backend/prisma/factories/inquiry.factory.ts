import { Prisma, InquiryStatus } from '@prisma/client';

export interface InquiryFactoryOptions {
  id?: string;
  vehicleId?: string | null;
  customerName: string;
  email: string;
  phone: string;
  message: string;
  preferredContactMethod?: string;
  status?: InquiryStatus;
  notes?: string | null;
  createdAt?: Date;
}

export function buildInquiryData(
  options: InquiryFactoryOptions,
  overrides?: Partial<Prisma.InquiryUncheckedCreateInput>,
): Prisma.InquiryUncheckedCreateInput {
  return {
    ...(options.id ? { id: options.id } : {}),
    vehicleId: options.vehicleId ?? null,
    customerName: options.customerName,
    email: options.email.trim().toLowerCase(),
    phone: options.phone.trim(),
    message: options.message,
    preferredContactMethod: options.preferredContactMethod ?? 'EMAIL',
    status: options.status ?? InquiryStatus.PENDING,
    notes: options.notes ?? null,
    ...(options.createdAt ? { createdAt: options.createdAt } : {}),
    ...overrides,
  };
}
