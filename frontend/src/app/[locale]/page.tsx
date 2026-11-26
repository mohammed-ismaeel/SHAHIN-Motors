import type { Metadata } from 'next';
import Image from 'next/image';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowRight,
  ArrowLeft,
  Gauge,
  Shield,
  Eye,
  Search,
  CheckCircle2,
  Sparkles,
  Car,
} from 'lucide-react';
import {
  getFeaturedVehicles,
  getVehicles,
  getBrands,
  Vehicle,
  VehicleBrand,
} from '@/lib/api/vehicles';
import { FeaturedInventory } from '@/components/inventory/FeaturedInventory';
import { ShowroomConsultationForm } from '@/components/consultation/ShowroomConsultationForm';
import { getOptimizedImageUrl } from '@/lib/media';
import { getAlternateUrls } from '@/lib/seo';

interface HomePageProps {
  params: {
    locale: string;
  };
}

export async function generateMetadata({
  params: { locale },
}: HomePageProps): Promise<Metadata> {
  const common = await getTranslations({ locale, namespace: 'common' });
  const hero = await getTranslations({ locale, namespace: 'hero' });
  const alternates = getAlternateUrls('/', locale);

  const title = `${common('brandName')} | ${common('showroom')}`;
  const description = hero('subheadline') || common('tagline');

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

export default async function HomePage({ params: { locale } }: HomePageProps) {
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'hero' });
  const common = await getTranslations({ locale, namespace: 'common' });
  const spotlight = await getTranslations({ locale, namespace: 'spotlight' });
  const services = await getTranslations({ locale, namespace: 'services' });
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const isRtl = locale === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  // 1. Pre-fetch live featured vehicles on the server with graceful fallback
  let initialVehicles: Vehicle[] | undefined;
  let initialError: string | null = null;
  try {
    initialVehicles = await getFeaturedVehicles(6);
  } catch (err: unknown) {
    initialError = err instanceof Error ? err.message : 'Unable to connect to vehicle inventory';
  }

  // 2. Deterministic showcase flagship selection:
  // Rule:
  // - Prefer the primary featured vehicle with AVAILABLE status
  // - Fallback to any AVAILABLE vehicle in initialVehicles
  // - Fallback to the first vehicle in initialVehicles
  // - If initialVehicles is empty, query the latest available published vehicle
  let showcaseVehicle: Vehicle | null = null;
  if (initialVehicles && initialVehicles.length > 0) {
    showcaseVehicle =
      initialVehicles.find((v) => v.isFeatured && v.status === 'AVAILABLE') ||
      initialVehicles.find((v) => v.status === 'AVAILABLE') ||
      initialVehicles[0] ||
      null;
  }
  if (!showcaseVehicle) {
    try {
      const fallbackData = await getVehicles({
        limit: 1,
        status: 'AVAILABLE',
        sortBy: 'created_desc',
      });
      if (fallbackData.items && fallbackData.items.length > 0) {
        showcaseVehicle = fallbackData.items[0];
      }
    } catch {
      // Graceful fallback: showcaseVehicle remains null
    }
  }

  // 3. Showcase price formatting
  let formattedShowcasePrice: string | null = null;
  if (showcaseVehicle) {
    if (showcaseVehicle.isPriceOnRequest || !showcaseVehicle.price) {
      formattedShowcasePrice = spotlight('priceOnRequest');
    } else {
      const numPrice = Number(showcaseVehicle.price);
      if (isNaN(numPrice)) {
        formattedShowcasePrice = spotlight('priceOnRequest');
      } else {
        try {
          formattedShowcasePrice = new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: showcaseVehicle.currency || 'USD',
            maximumFractionDigits: 0,
          }).format(numPrice);
        } catch {
          formattedShowcasePrice = `${showcaseVehicle.currency || 'USD'} ${numPrice.toLocaleString(locale)}`;
        }
      }
    }
  }

  const rawShowcaseUrl =
    showcaseVehicle?.primaryImage?.url ||
    (showcaseVehicle?.images && showcaseVehicle.images[0]?.url) ||
    null;
  const showcaseImageUrl = rawShowcaseUrl
    ? getOptimizedImageUrl(rawShowcaseUrl, 'large')
    : null;

  // 4. Pre-fetch live published marques from existing API
  let publishedBrands: VehicleBrand[] = [];
  try {
    publishedBrands = await getBrands({ next: { revalidate: 60 } });
  } catch {
    publishedBrands = [];
  }

  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden bg-obsidian-950 text-white">
      {/* Background Studio Lighting Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[500px] bg-gradient-to-b from-racing-red/10 via-transparent to-transparent blur-3xl pointer-events-none -z-10" />

      {/* 1. HERO SECTION */}
      <section
        id="hero"
        className="w-full max-w-7xl px-6 sm:px-8 pt-16 sm:pt-24 pb-16 text-center flex flex-col items-center"
      >
        {/* Heritage Badge */}
        <Badge
          variant="default"
          className="mb-6 px-4 py-1.5 text-xs tracking-widest border-racing-red/40 bg-racing-red/10 text-racing-red font-medium"
        >
          <Sparkles className="h-3.5 w-3.5 mr-2 rtl:ml-2 rtl:mr-0 inline text-racing-red" />
          {t('badge')}
        </Badge>

        {/* Hero Title */}
        <h1 className="max-w-4xl text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white mb-6 leading-tight">
          <span className="metallic-silver-text">{t('headline')}</span>
        </h1>

        {/* Hero Subtitle */}
        <p className="max-w-2xl text-base sm:text-lg text-titanium-muted mb-10 leading-relaxed">
          {t('subheadline')}
        </p>

        {/* Action Buttons: Clean localized navigation */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-16">
          <Link href="/inventory" className="focus:outline-none">
            <Button variant="primary" size="lg" className="group shadow-glow-red">
              {t('exploreInventory')}
              <ArrowIcon className="h-4 w-4 ml-2 rtl:mr-2 rtl:ml-0 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </Button>
          </Link>
          <a href="#inquiries" className="focus:outline-none">
            <Button variant="secondary" size="lg">
              {t('requestConsultation')}
            </Button>
          </a>
        </div>

        {/* Cinematic Studio Showcase Visual (Dynamic Flagship Vehicle) */}
        <div className="relative w-full max-w-5xl rounded-none border border-white/10 bg-obsidian-900/80 p-2 sm:p-3 shadow-luxury-card backdrop-blur-md">
          {showcaseVehicle ? (
            <Link
              href={`/inventory/${showcaseVehicle.id}`}
              className="group block relative h-[280px] sm:h-[420px] md:h-[520px] w-full overflow-hidden bg-black focus:outline-none focus:ring-1 focus:ring-racing-red"
              aria-label={`${showcaseVehicle.brand.name} ${showcaseVehicle.model}`}
            >
              {showcaseImageUrl ? (
                <Image
                  src={showcaseImageUrl}
                  alt={`${showcaseVehicle.brand.name} ${showcaseVehicle.model}`}
                  fill
                  priority
                  sizes="(max-width: 1280px) 100vw, 1200px"
                  className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="flex flex-col items-center justify-center w-full h-full p-8 text-center bg-gradient-to-br from-obsidian-950 via-obsidian-900 to-black">
                  <div className="h-16 w-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-racing-red">
                    <Car className="h-8 w-8" />
                  </div>
                  <span className="text-sm uppercase tracking-widest text-titanium-muted font-mono">
                    {spotlight('imagePending')}
                  </span>
                </div>
              )}

              {/* Subtle Gradient Overlays */}
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950 via-transparent to-black/30 pointer-events-none" />

              {/* Spec Highlights Overlay Badge */}
              <div className="absolute bottom-4 left-4 rtl:left-auto rtl:right-4 flex flex-wrap items-center gap-2 sm:gap-3 bg-obsidian-950/85 backdrop-blur-md border border-white/15 px-3 py-2 text-xs">
                <span className="flex items-center gap-1.5 font-bold text-racing-red uppercase tracking-wider">
                  <Gauge className="h-3.5 w-3.5 text-racing-red" />
                  {common('featured')}
                </span>
                <span className="text-white/30">•</span>
                <span className="text-chrome font-semibold">
                  {showcaseVehicle.brand.name} {showcaseVehicle.model}
                  {showcaseVehicle.trim ? ` ${showcaseVehicle.trim}` : ''}
                </span>
                {showcaseVehicle.year ? (
                  <>
                    <span className="text-white/30 hidden sm:inline">•</span>
                    <span className="text-titanium-muted font-mono hidden sm:inline">
                      {showcaseVehicle.year}
                    </span>
                  </>
                ) : null}
                {showcaseVehicle.powerHp ? (
                  <>
                    <span className="text-white/30 hidden sm:inline">•</span>
                    <span className="text-titanium-muted hidden sm:inline">
                      {showcaseVehicle.powerHp} HP
                    </span>
                  </>
                ) : null}
                {formattedShowcasePrice ? (
                  <>
                    <span className="text-white/30">•</span>
                    <span className="text-chrome font-mono font-semibold">
                      {formattedShowcasePrice}
                    </span>
                  </>
                ) : null}
              </div>
            </Link>
          ) : (
            /* Premium Empty Showcase State */
            <div className="relative h-[240px] sm:h-[340px] w-full overflow-hidden bg-gradient-to-br from-obsidian-950 via-obsidian-900 to-black flex flex-col items-center justify-center p-8 text-center border border-white/5">
              <div className="h-16 w-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-racing-red">
                <Sparkles className="h-8 w-8" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-white mb-2">
                {common('showroom')}
              </h3>
              <p className="max-w-md text-xs sm:text-sm text-titanium-muted leading-relaxed mb-6">
                {spotlight('emptySubtitle')}
              </p>
              <Link href="/contact">
                <Button variant="secondary" size="sm" className="text-xs uppercase tracking-wider">
                  {spotlight('emptyAction')}
                </Button>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 2. FEATURED INVENTORY SPOTLIGHT (CURATED PORTFOLIO) */}
      <section
        id="collection"
        className="w-full max-w-7xl px-6 sm:px-8 py-20 border-t border-white/10"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <Badge
              variant="outline"
              className="mb-3 px-3 py-1 text-xs tracking-widest text-racing-red border-racing-red/40 font-medium"
            >
              {spotlight('badge')}
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
              {spotlight('title')}
            </h2>
            <p className="mt-2 text-sm text-titanium-muted max-w-xl">
              {spotlight('subtitle')}
            </p>
          </div>
          <Link href="/inventory" className="self-start sm:self-auto focus:outline-none">
            <Button variant="secondary" size="sm" className="group">
              {common('exploreCollection')}
              <ArrowIcon className="h-3.5 w-3.5 ml-2 rtl:mr-2 rtl:ml-0 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </Button>
          </Link>
        </div>

        {/* Live Featured Showroom Collection */}
        <FeaturedInventory
          initialVehicles={initialVehicles}
          initialError={initialError}
          locale={locale}
        />
      </section>

      {/* 3. MARQUE EXCELLENCE (PRESTIGE BRANDS) */}
      <section
        id="brands"
        className="w-full max-w-7xl px-6 sm:px-8 py-16 border-t border-white/10"
      >
        <div className="text-center max-w-2xl mx-auto mb-10">
          <Badge
            variant="outline"
            className="mb-2 text-xs tracking-widest border-white/15 text-chrome font-medium"
          >
            {nav('brands')}
          </Badge>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            {common('brandName')} {nav('brands')}
          </h3>
        </div>

        {publishedBrands.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {publishedBrands.map((brand) => (
              <Link
                key={brand.id || brand.slug}
                href={`/brands/${brand.slug}`}
                className="flex flex-col items-center justify-center p-5 border border-white/10 bg-obsidian-900/60 hover:border-racing-red/50 hover:bg-obsidian-900 transition-all duration-300 text-center group"
              >
                {brand.logoUrl ? (
                  <div className="relative h-10 w-10 mb-3 flex items-center justify-center">
                    <Image
                      src={brand.logoUrl}
                      alt={locale === 'ar' ? `شعار ${brand.name}` : `${brand.name} Emblem`}
                      width={40}
                      height={40}
                      loading="lazy"
                      className="object-contain max-h-10 max-w-10 opacity-80 group-hover:opacity-100 transition-opacity"
                    />
                  </div>
                ) : null}
                <span className="text-sm font-bold tracking-wider text-white uppercase group-hover:text-racing-red transition-colors">
                  {brand.name}
                </span>
                {brand.country ? (
                  <span className="text-xs text-titanium-muted tracking-widest uppercase mt-1">
                    {brand.country}
                  </span>
                ) : null}
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-titanium-muted text-sm border border-white/5 bg-obsidian-900/40">
            <span>{spotlight('emptyTitle')}</span>
          </div>
        )}
      </section>

      {/* 4. CLIENT SERVICES */}
      <section
        id="services"
        className="w-full max-w-7xl px-6 sm:px-8 py-20 border-t border-white/10"
      >
        <div className="text-center max-w-2xl mx-auto mb-14">
          <Badge
            variant="default"
            className="mb-3 px-3 py-1 text-xs tracking-widest border-racing-red/30 bg-racing-red/10 text-racing-red font-medium"
          >
            {services('badge')}
          </Badge>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
            {services('title')}
          </h2>
          <p className="mt-3 text-sm text-titanium-muted">
            {services('subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Service 1 */}
          <div className="p-8 border border-white/10 bg-obsidian-900/70 hover:border-racing-red/40 transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="h-10 w-10 flex items-center justify-center border border-racing-red/40 bg-racing-red/10 mb-6">
                <Eye className="h-5 w-5 text-racing-red" />
              </div>
              <h3 className="text-base font-bold text-white mb-3">
                {services('service1Title')}
              </h3>
              <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
                {services('service1Desc')}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-white/5">
              <span className="text-xs font-semibold tracking-wider text-chrome uppercase flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-racing-red" />
                Discreet & Confidential
              </span>
            </div>
          </div>

          {/* Service 2 */}
          <div className="p-8 border border-white/10 bg-obsidian-900/70 hover:border-racing-red/40 transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="h-10 w-10 flex items-center justify-center border border-racing-red/40 bg-racing-red/10 mb-6">
                <Search className="h-5 w-5 text-racing-red" />
              </div>
              <h3 className="text-base font-bold text-white mb-3">
                {services('service2Title')}
              </h3>
              <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
                {services('service2Desc')}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-white/5">
              <span className="text-xs font-semibold tracking-wider text-chrome uppercase flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-racing-red" />
                Global Acquisition Network
              </span>
            </div>
          </div>

          {/* Service 3 */}
          <div className="p-8 border border-white/10 bg-obsidian-900/70 hover:border-racing-red/40 transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="h-10 w-10 flex items-center justify-center border border-racing-red/40 bg-racing-red/10 mb-6">
                <Shield className="h-5 w-5 text-racing-red" />
              </div>
              <h3 className="text-base font-bold text-white mb-3">
                {services('service3Title')}
              </h3>
              <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
                {services('service3Desc')}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-white/5">
              <span className="text-xs font-semibold tracking-wider text-chrome uppercase flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-racing-red" />
                Accredited Appraisals
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 5. APPOINTMENT & CONSULTATION MODULE */}
      <section id="inquiries" className="w-full max-w-7xl px-6 sm:px-8 pb-24">
        <ShowroomConsultationForm vehicles={initialVehicles || []} locale={locale} />
      </section>
    </div>
  );
}
