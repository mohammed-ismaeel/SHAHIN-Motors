import { Prisma } from '@prisma/client';

export interface VehicleImageFactoryOptions {
  id?: string;
  vehicleId: string;
  url: string;
  altText?: string | null;
  isPrimary?: boolean;
  sortOrder?: number;
}

export function buildVehicleImageData(
  options: VehicleImageFactoryOptions,
  overrides?: Partial<Prisma.VehicleImageUncheckedCreateInput>,
): Prisma.VehicleImageUncheckedCreateInput {
  return {
    ...(options.id ? { id: options.id } : {}),
    vehicleId: options.vehicleId,
    url: options.url,
    altText: options.altText ?? null,
    isPrimary: options.isPrimary ?? false,
    sortOrder: options.sortOrder ?? 0,
    ...overrides,
  };
}
