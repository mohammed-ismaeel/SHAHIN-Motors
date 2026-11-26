import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { getCachedVehicleById } from '@/lib/api/vehicles-server';
import { VehicleGallery } from '@/components/vehicle-detail/VehicleGallery';
import { VehicleSpecsGrid } from '@/components/vehicle-detail/VehicleSpecsGrid';
import { VehicleInquiryCard } from '@/components/vehicle-detail/VehicleInquiryCard';
import { Link } from '@/i18n/routing';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { sanitizeMetadataText } from '@/lib/metadata-utils';
import { getAlternateUrls } from '@/lib/seo';

interface VehicleDetailPageProps {
  params: {
    locale: string;
    id: string;
  };
}

export async function generateMetadata({
  params: { locale, id },
}: VehicleDetailPageProps): Promise<Metadata> {
  const common = await getTranslations({ locale, namespace: 'common' });

  try {
    const vehicle = await getCachedVehicleById(id);
    if (!vehicle) {
      return {
        title: `Vehicle Not Found | ${common('brandName')}`,
        description: 'The requested vehicle is not available in our showroom collection.',
      };
    }

    const yearPrefix = vehicle.year ? `${vehicle.year} ` : '';
    const cleanBrand = sanitizeMetadataText(vehicle.brand?.name);
    const cleanModel = sanitizeMetadataText(vehicle.model);
    const cleanTrim = vehicle.trim ? sanitizeMetadataText(vehicle.trim) : '';
    const trimSuffix = cleanTrim ? ` (${cleanTrim})` : '';

    const vehicleHeading = cleanModel
      ? `${yearPrefix}${cleanBrand ? cleanBrand + ' ' : ''}${cleanModel}${trimSuffix}`.trim()
      : cleanBrand || common('brandName');

    const title = `${vehicleHeading} | ${common('brandName')}`;

    const rawDescription =
      locale === 'ar'
        ? vehicle.descriptionAr || vehicle.descriptionEn
        : vehicle.descriptionEn || vehicle.descriptionAr;

    const sanitizedDescription = sanitizeMetadataText(rawDescription);

    // Provide safe, non-empty localized fallback if sanitization leaves a field empty
    const description =
      sanitizedDescription ||
      (locale === 'ar'
        ? `استكشف ${vehicleHeading} المتاحة لدى ${common('brandName')}.`
        : `Explore the ${vehicleHeading} available at ${common('brandName')}.`);

    const alternates = getAlternateUrls(`/inventory/${id}`, locale);

    return {
      title,
      description,
      alternates,
      openGraph: {
        title,
        description,
        url: alternates.canonical,
        images: vehicle.primaryImage?.url ? [{ url: vehicle.primaryImage.url }] : [],
      },
    };
  } catch {
    const alternates = getAlternateUrls(`/inventory/${id}`, locale);
    return {
      title: `Prestige Inventory | ${common('brandName')}`,
      description: common('tagline'),
      alternates,
    };
  }
}

export default async function VehicleDetailPage({
  params: { locale, id },
}: VehicleDetailPageProps) {
  setRequestLocale(locale);

  let vehicle;
  try {
    vehicle = await getCachedVehicleById(id);
  } catch (err: unknown) {
    // If API failed or is unreachable, throw or handle
    throw err;
  }

  if (!vehicle) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: 'vehicleDetail' });
  const catalog = await getTranslations({ locale, namespace: 'catalog' });
  const isRtl = locale === 'ar';
  const BackArrow = isRtl ? ChevronRight : ChevronLeft;

  const vehicleTitle = `${vehicle.brand.name} ${vehicle.model}${
    vehicle.trim ? ` (${vehicle.trim})` : ''
  }`;

  // Localized narrative description
  const localizedDescription =
    locale === 'ar'
      ? vehicle.descriptionAr || vehicle.descriptionEn
      : vehicle.descriptionEn || vehicle.descriptionAr;

  return (
    <div className="relative min-h-screen bg-obsidian-950 text-white">
      {/* Subtle Studio Ambient Lighting */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[350px] bg-gradient-to-b from-racing-red/10 via-transparent to-transparent blur-3xl pointer-events-none -z-10" />

      <div className="mx-auto max-w-7xl px-6 sm:px-8 py-8 sm:py-12">
        {/* Breadcrumb Navigation & Back Link */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10 mb-8">
          <Link
            href="/inventory"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm uppercase tracking-wider text-titanium-muted hover:text-white transition-colors group"
          >
            <BackArrow className="h-4 w-4 transition-transform group-hover:-translate-x-1 rtl:group-hover:translate-x-1" />
            <span>{t('backToInventory')}</span>
          </Link>

          <div className="text-xs uppercase tracking-widest text-titanium-muted/80 font-mono hidden md:block">
            <span>{catalog('title')}</span>
            <span className="mx-2 text-white/30">/</span>
            <span className="text-chrome font-semibold">{vehicle.brand.name}</span>
            <span className="mx-2 text-white/30">/</span>
            <span className="text-white">{vehicle.model}</span>
          </div>
        </div>

        {/* Vehicle Header */}
        <div className="mb-8 space-y-2">
          <div className="flex items-center gap-3">
            <span className="text-sm uppercase tracking-widest text-racing-red font-semibold font-mono">
              {vehicle.brand.name}
            </span>
            {vehicle.year ? (
              <span className="bg-obsidian-900 border border-white/10 text-titanium-muted px-2.5 py-0.5 text-xs font-mono">
                {vehicle.year}
              </span>
            ) : null}
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            <span className="metallic-silver-text">{vehicle.model}</span>
            {vehicle.trim ? (
              <span className="text-xl sm:text-2xl font-normal text-titanium-muted block sm:inline sm:ml-3 rtl:sm:mr-3">
                {vehicle.trim}
              </span>
            ) : null}
          </h1>
        </div>

        {/* Main 2-Column Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left / Center 2 Columns: Media Gallery & Specifications */}
          <div className="lg:col-span-2 space-y-10">
            {/* Gallery */}
            <VehicleGallery images={vehicle.images} vehicleTitle={vehicleTitle} />

            {/* Narrative Description (Rendered only when real description data exists) */}
            {localizedDescription ? (
              <Card className="border-white/10 bg-obsidian-900/80 shadow-luxury-card backdrop-blur-md">
                <CardHeader className="border-b border-white/5 pb-4">
                  <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                    <FileText className="h-5 w-5 text-racing-red" />
                    {t('description')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <p className="text-sm sm:text-base text-titanium-muted leading-relaxed whitespace-pre-line">
                    {localizedDescription}
                  </p>
                </CardContent>
              </Card>
            ) : null}

            {/* Technical Specifications */}
            <VehicleSpecsGrid vehicle={vehicle} locale={locale} />
          </div>

          {/* Right Column: Sticky Inquiry & Acquisition Concierge Card */}
          <div className="lg:col-span-1">
            <VehicleInquiryCard vehicle={vehicle} locale={locale} />
          </div>
        </div>
      </div>
    </div>
  );
}
