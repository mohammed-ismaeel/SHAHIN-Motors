import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { getVehicles } from '@/lib/api/vehicles';
import { getCachedBrands } from '@/lib/api/vehicles-server';
import { VehicleCard } from '@/components/inventory/VehicleCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/routing';
import { sanitizeMetadataText } from '@/lib/metadata-utils';
import { getAlternateUrls } from '@/lib/seo';
import {
  ChevronRight,
  ChevronLeft,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Shield,
  Layers,
} from 'lucide-react';

interface BrandDetailPageProps {
  params: {
    locale: string;
    slug: string;
  };
}

export async function generateMetadata({
  params: { locale, slug },
}: BrandDetailPageProps): Promise<Metadata> {
  const common = await getTranslations({ locale, namespace: 'common' });
  const t = await getTranslations({ locale, namespace: 'brands' });

  try {
    const brands = await getCachedBrands();
    const brand = brands.find((b) => b.slug.toLowerCase() === slug.toLowerCase());

    const alternates = getAlternateUrls(`/brands/${slug}`, locale);

    if (!brand) {
      return {
        title: `${t('notFoundTitle')} | ${common('brandName')}`,
        description: t('notFoundSubtitle'),
        alternates,
      };
    }

    const cleanBrandName = sanitizeMetadataText(brand.name);
    const title = `${cleanBrandName} | ${common('brandName')}`;

    const rawDescription =
      brand.description ||
      (locale === 'ar'
        ? `استكشف مجموعتنا المختارة من سيارات ${cleanBrandName} الفاخرة وعالية الأداء لدى ${common('brandName')}.`
        : `Explore our curated selection of ${cleanBrandName} performance and luxury vehicles available at ${common('brandName')}.`);

    const description = sanitizeMetadataText(rawDescription) || title;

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
  } catch {
    const alternates = getAlternateUrls(`/brands/${slug}`, locale);
    return {
      title: `${common('brandName')}`,
      description: common('tagline'),
      alternates,
    };
  }
}

export default async function BrandDetailPage({
  params: { locale, slug },
}: BrandDetailPageProps) {
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'brands' });
  const isRtl = locale === 'ar';
  const BreadcrumbChevron = isRtl ? ChevronLeft : ChevronRight;
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  // 1. Resolve brand metadata using the public brand-list API
  const brands = await getCachedBrands();
  const brand = brands.find((b) => b.slug.toLowerCase() === slug.toLowerCase());

  if (!brand) {
    notFound();
    return null;
  }

  // 2. Fetch public eligible inventory for this brand using getVehicles({ brandSlug: slug })
  // Strict publication and status enforcement is guaranteed by getVehicles (isPublished: true, excludes SOLD, strips VIN)
  let vehicles: Awaited<ReturnType<typeof getVehicles>>['items'] = [];
  try {
    const vehiclesData = await getVehicles(
      { brandSlug: brand.slug },
      { next: { revalidate: 30 } },
    );
    vehicles = vehiclesData.items;
  } catch {
    // If vehicle inventory request encounters an error, fall back to empty list for resilient presentation
    vehicles = [];
  }

  return (
    <div
      data-testid="brand-detail-page"
      className="relative flex flex-col items-center justify-center overflow-hidden bg-obsidian-950 text-white min-h-[70vh] pb-24"
    >
      {/* Background Studio Lighting Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[400px] bg-gradient-to-b from-racing-red/10 via-transparent to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="w-full max-w-7xl px-6 sm:px-8 pt-8 pb-4 flex items-center text-xs text-titanium-muted"
      >
        <Link
          href="/"
          className="hover:text-white transition-colors focus:outline-none focus:text-white"
        >
          {t('breadcrumbHome')}
        </Link>
        <BreadcrumbChevron className="h-3.5 w-3.5 mx-2 text-titanium-muted/60" />
        <Link
          href="/brands"
          className="hover:text-white transition-colors focus:outline-none focus:text-white"
        >
          {t('breadcrumbBrands')}
        </Link>
        <BreadcrumbChevron className="h-3.5 w-3.5 mx-2 text-titanium-muted/60" />
        <span className="text-chrome font-semibold truncate">{brand.name}</span>
      </nav>

      {/* Brand Hero Section */}
      <section className="w-full max-w-7xl px-6 sm:px-8 py-8 sm:py-12 border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            {brand.country && (
              <Badge
                variant="default"
                className="px-3 py-1 text-xs tracking-widest border-racing-red/40 bg-racing-red/10 text-racing-red font-medium uppercase"
              >
                <Shield className="h-3 w-3 mr-1.5 rtl:ml-1.5 rtl:mr-0 inline text-racing-red" />
                {brand.country}
              </Badge>
            )}

            <Badge
              variant="secondary"
              className="px-3 py-1 text-xs tracking-wider bg-white/5 border-white/10 text-titanium-muted"
            >
              {t('activeAllocations', { count: vehicles.length })}
            </Badge>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            <span className="metallic-silver-text">{brand.name}</span>
          </h1>

          {brand.description && (
            <p className="text-sm sm:text-base text-titanium-muted leading-relaxed">
              {brand.description}
            </p>
          )}
        </div>

        {/* Quick Navigation CTAs */}
        <div className="flex items-center gap-3 shrink-0">
          <Link href="/brands" className="focus:outline-none">
            <Button variant="secondary" size="sm" className="text-xs">
              <Layers className="h-3.5 w-3.5 mr-1.5 rtl:ml-1.5 rtl:mr-0 inline" />
              {t('backToDirectory')}
            </Button>
          </Link>
          <Link href="/inventory" className="focus:outline-none">
            <Button variant="outline" size="sm" className="text-xs">
              {t('exploreAllInventory')}
            </Button>
          </Link>
        </div>
      </section>

      {/* Vehicle Allocations Section */}
      <main className="w-full max-w-7xl px-6 sm:px-8 pt-10">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            {t('allocationsHeading')}
          </h2>
          <span className="text-xs text-titanium-muted">
            {t('activeAllocations', { count: vehicles.length })}
          </span>
        </div>

        {vehicles.length > 0 ? (
          /* Live Public Vehicles Grid */
          <div
            data-testid="brand-vehicles-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            {vehicles.map((vehicle) => (
              <VehicleCard key={vehicle.id} vehicle={vehicle} locale={locale} />
            ))}
          </div>
        ) : (
          /* Empty Allocations State with Non-Guaranteed General Inquiry CTA */
          <div
            data-testid="brand-empty-inventory"
            className="my-8 p-8 sm:p-14 border border-white/10 bg-obsidian-900/70 max-w-2xl mx-auto text-center space-y-6 shadow-luxury-card backdrop-blur-sm"
          >
            <div className="mx-auto h-16 w-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-racing-red">
              <Sparkles className="h-8 w-8" />
            </div>

            <div className="space-y-3">
              <h3 className="text-xl sm:text-2xl font-bold text-white">
                {t('emptyAllocationsTitle')}
              </h3>
              <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
                {t('emptyAllocationsSubtitle', { brand: brand.name })}
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/#inquiries" className="w-full sm:w-auto focus:outline-none">
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full sm:w-auto shadow-glow-red group text-xs"
                >
                  <span>{t('emptyAction')}</span>
                  <ArrowIcon className="h-4 w-4 ml-2 rtl:mr-2 rtl:ml-0 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                </Button>
              </Link>
              <Link href="/inventory" className="w-full sm:w-auto focus:outline-none">
                <Button variant="secondary" size="sm" className="w-full sm:w-auto text-xs">
                  {t('exploreAllInventory')}
                </Button>
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
