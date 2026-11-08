import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { getBrands, VehicleBrand } from '@/lib/api/vehicles';
import { BrandDirectoryView } from '@/components/brand/BrandDirectoryView';

interface BrandsPageProps {
  params: {
    locale: string;
  };
}

export async function generateMetadata({
  params: { locale },
}: BrandsPageProps): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'brands' });
  const common = await getTranslations({ locale, namespace: 'common' });

  return {
    title: `${t('directoryTitle')} | ${common('brandName')}`,
    description: t('directorySubtitle'),
  };
}

export default async function BrandsPage({
  params: { locale },
}: BrandsPageProps) {
  setRequestLocale(locale);

  let brands: VehicleBrand[] = [];
  let initialError: string | null = null;

  try {
    brands = await getBrands({ next: { revalidate: 300 } }, { throwOnError: true });
  } catch (err: unknown) {
    initialError =
      err instanceof Error ? err.message : 'Unable to connect to brand directory service';
  }

  return (
    <BrandDirectoryView
      initialBrands={brands}
      initialError={initialError}
      locale={locale}
    />
  );
}
