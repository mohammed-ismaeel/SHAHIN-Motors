import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { Badge } from '@/components/ui/badge';
import { ServiceCard } from '@/components/services/ServiceCard';
import { SpecialOrdersSection } from '@/components/services/SpecialOrdersSection';
import { getAlternateUrls } from '@/lib/seo';
import {
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Car,
  Layers,
  Eye,
  Gauge,
  Scale,
} from 'lucide-react';

interface ServicesPageProps {
  params: {
    locale: string;
  };
}

export async function generateMetadata({
  params: { locale },
}: ServicesPageProps): Promise<Metadata> {
  const common = await getTranslations({ locale, namespace: 'common' });
  const t = await getTranslations({ locale, namespace: 'servicesPage' });
  const alternates = getAlternateUrls('/services', locale);

  const title = `${t('title')} | ${common('brandName')}`;
  const description = t('subtitle');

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

export default async function ServicesPage({
  params: { locale },
}: ServicesPageProps) {
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'servicesPage' });
  const isRtl = locale === 'ar';
  const BreadcrumbChevron = isRtl ? ChevronLeft : ChevronRight;

  const coreServices = [
    {
      badge: t('service1.badge'),
      title: t('service1.title'),
      description: t('service1.description'),
      notice: t('service1.notice'),
      actionText: t('service1.action'),
      actionHref: '/inventory',
      icon: Car,
    },
    {
      badge: t('service2.badge'),
      title: t('service2.title'),
      description: t('service2.description'),
      notice: t('service2.notice'),
      actionText: t('service2.action'),
      actionHref: '/brands',
      icon: Layers,
    },
    {
      badge: t('service3.badge'),
      title: t('service3.title'),
      description: t('service3.description'),
      notice: t('service3.notice'),
      actionText: t('service3.action'),
      actionHref: '/#inquiries',
      icon: Eye,
    },
    {
      badge: t('service4.badge'),
      title: t('service4.title'),
      description: t('service4.description'),
      notice: t('service4.notice'),
      actionText: t('service4.action'),
      actionHref: '/#inquiries',
      icon: Gauge,
    },
    {
      badge: t('service5.badge'),
      title: t('service5.title'),
      description: t('service5.description'),
      notice: t('service5.notice'),
      actionText: t('service5.action'),
      actionHref: '/#inquiries',
      icon: Scale,
    },
  ];

  return (
    <div
      data-testid="services-page"
      className="relative flex flex-col items-center justify-center overflow-hidden bg-obsidian-950 text-white min-h-[70vh] pb-24"
    >
      {/* Background Lighting Glow */}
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
        <span className="text-chrome font-semibold truncate">
          {t('breadcrumbServices')}
        </span>
      </nav>

      {/* Cinematic Hero */}
      <section className="w-full max-w-7xl px-6 sm:px-8 pt-8 sm:pt-14 pb-12 text-center flex flex-col items-center">
        <Badge
          variant="default"
          className="mb-4 px-4 py-1.5 text-xs tracking-widest border-racing-red/40 bg-racing-red/10 text-racing-red font-medium uppercase"
        >
          <Sparkles className="h-3.5 w-3.5 mr-2 rtl:ml-2 rtl:mr-0 inline text-racing-red" />
          {t('badge')}
        </Badge>

        <h1 className="max-w-4xl text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-4 leading-tight">
          <span className="metallic-silver-text">{t('title')}</span>
        </h1>

        <p className="max-w-2xl text-sm sm:text-base text-titanium-muted leading-relaxed">
          {t('subtitle')}
        </p>
      </section>

      {/* Core Services Section */}
      <section className="w-full max-w-7xl px-6 sm:px-8 py-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-white">
            {t('servicesHeading')}
          </h2>
          <p className="text-xs sm:text-sm text-titanium-muted">
            {t('servicesSubheading')}
          </p>
        </div>

        {/* Responsive Grid: 1 col on mobile, 2 col on tablet, 3 col on desktop */}
        <div
          data-testid="core-services-grid"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {coreServices.map((service, index) => (
            <ServiceCard
              key={index}
              badge={service.badge}
              title={service.title}
              description={service.description}
              notice={service.notice}
              actionText={service.actionText}
              actionHref={service.actionHref}
              icon={service.icon}
              locale={locale}
            />
          ))}
        </div>
      </section>

      {/* Special Vehicle Orders Section */}
      <SpecialOrdersSection locale={locale} />
    </div>
  );
}
