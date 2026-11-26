import { Prisma } from '@prisma/client';

export interface BrandFactoryOptions {
  id?: string;
  name: string;
  slug?: string;
  country: string;
  description?: string;
  logoUrl?: string | null;
  isPublished?: boolean;
}

export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildBrandData(
  options: BrandFactoryOptions,
  overrides?: Partial<Prisma.BrandCreateInput>,
): Prisma.BrandCreateInput {
  const slug = options.slug || generateSlug(options.name);

  return {
    ...(options.id ? { id: options.id } : {}),
    name: options.name,
    slug,
    country: options.country,
    description: options.description ?? null,
    logoUrl: options.logoUrl ?? null,
    isPublished: options.isPublished ?? true,
    ...overrides,
  };
}
