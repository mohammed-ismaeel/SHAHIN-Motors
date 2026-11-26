import {
  Prisma,
  BodyType,
  FuelType,
  Transmission,
  VehicleStatus,
} from '@prisma/client';

export interface VehicleFactoryOptions {
  id?: string;
  brandId: string;
  model: string;
  trim?: string | null;
  year: number;
  price?: number | null;
  isPriceOnRequest?: boolean;
  currency?: string;
  mileage?: number;
  mileageUnit?: string;
  bodyType: BodyType;
  fuelType: FuelType;
  transmission: Transmission;
  drivetrain?: string | null;
  engineSize?: string | null;
  powerHp?: number | null;
  exteriorColor: string;
  interiorColor: string;
  vin?: string | null;
  status?: VehicleStatus;
  isFeatured?: boolean;
  isPublished?: boolean;
  specifications?: Prisma.InputJsonValue;
  descriptionEn?: string | null;
  descriptionAr?: string | null;
}

export function buildVehicleData(
  options: VehicleFactoryOptions,
  overrides?: Partial<Prisma.VehicleUncheckedCreateInput>,
): Prisma.VehicleUncheckedCreateInput {
  const isPriceOnRequest = options.isPriceOnRequest ?? (options.price === null || options.price === undefined);

  return {
    ...(options.id ? { id: options.id } : {}),
    brandId: options.brandId,
    model: options.model,
    trim: options.trim ?? null,
    year: options.year,
    price: isPriceOnRequest || options.price === null || options.price === undefined
      ? null
      : new Prisma.Decimal(options.price),
    isPriceOnRequest,
    currency: options.currency ?? 'USD',
    mileage: options.mileage ?? 0,
    mileageUnit: options.mileageUnit ?? 'km',
    bodyType: options.bodyType,
    fuelType: options.fuelType,
    transmission: options.transmission,
    drivetrain: options.drivetrain ?? null,
    engineSize: options.engineSize ?? null,
    powerHp: options.powerHp ?? null,
    exteriorColor: options.exteriorColor,
    interiorColor: options.interiorColor,
    vin: options.vin ?? null,
    status: options.status ?? VehicleStatus.AVAILABLE,
    isFeatured: options.isFeatured ?? false,
    isPublished: options.isPublished ?? false,
    specifications: options.specifications ?? Prisma.DbNull,
    descriptionEn: options.descriptionEn ?? null,
    descriptionAr: options.descriptionAr ?? null,
    ...overrides,
  };
}
