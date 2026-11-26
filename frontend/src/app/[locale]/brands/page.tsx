import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { getBrands, VehicleBrand } from '@/lib/api/vehicles';
import { BrandDirectoryView } from '@/components/brand/BrandDirectoryView';
import { getAlternateUrls } from '@/lib/seo';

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
  const alternates = getAlternateUrls('/brands', locale);

  const title = `${t('directoryTitle')} | ${common('brandName')}`;
  const description = t('directorySubtitle');

  return {
    title,
    description,
    alternates,
    openGraph: {
      title,
      description,
      url: alternates.canonical,
    },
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
