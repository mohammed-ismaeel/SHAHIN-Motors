import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getAlternateUrls } from '@/lib/seo';
import {
  ChevronRight,
  ChevronLeft,
  Calendar,
  Car,
  Layers,
  HelpCircle,
  ArrowRight,
  ArrowLeft,
  Info,
  ShieldAlert,
  Building2,
  Lock,
} from 'lucide-react';

interface ContactPageProps {
  params: {
    locale: string;
  };
}

export async function generateMetadata({
  params: { locale },
}: ContactPageProps): Promise<Metadata> {
  const common = await getTranslations({ locale, namespace: 'common' });
  const t = await getTranslations({ locale, namespace: 'contact' });
  const alternates = getAlternateUrls('/contact', locale);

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

export default async function ContactPage({
  params: { locale },
}: ContactPageProps) {
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'contact' });
  const isRtl = locale === 'ar';
  const BreadcrumbChevron = isRtl ? ChevronLeft : ChevronRight;
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const pathways = [
    {
      badge: t('pathway1.badge'),
      title: t('pathway1.title'),
      description: t('pathway1.description'),
      notice: t('pathway1.notice'),
      actionText: t('pathway1.action'),
      actionHref: '/#inquiries',
      icon: Calendar,
      variant: 'primary' as const,
    },
    {
      badge: t('pathway2.badge'),
      title: t('pathway2.title'),
      description: t('pathway2.description'),
      notice: t('pathway2.notice'),
      actionText: t('pathway2.action'),
      actionHref: '/inventory',
      icon: Car,
      variant: 'secondary' as const,
    },
    {
      badge: t('pathway3.badge'),
      title: t('pathway3.title'),
      description: t('pathway3.description'),
      notice: t('pathway3.notice'),
      actionText: t('pathway3.action'),
      actionHref: '/brands',
      icon: Layers,
      variant: 'secondary' as const,
    },
    {
      badge: t('pathway4.badge'),
      title: t('pathway4.title'),
      description: t('pathway4.description'),
      notice: t('pathway4.notice'),
      actionText: t('pathway4.action'),
      actionHref: '/faq',
      icon: HelpCircle,
      variant: 'outline' as const,
    },
  ];

  return (
    <div
      data-testid="contact-page"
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
          {t('breadcrumbContact')}
        </span>
      </nav>

      {/* Hero Header */}
      <section className="w-full max-w-7xl px-6 sm:px-8 pt-8 sm:pt-14 pb-12 text-center flex flex-col items-center">
        <Badge
          variant="default"
          className="mb-4 px-4 py-1.5 text-xs tracking-widest border-racing-red/40 bg-racing-red/10 text-racing-red font-medium uppercase"
        >
          <Building2 className="h-3.5 w-3.5 mr-2 rtl:ml-2 rtl:mr-0 inline text-racing-red" />
          {t('badge')}
        </Badge>

        <h1 className="max-w-4xl text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-4 leading-tight">
          <span className="metallic-silver-text">{t('title')}</span>
        </h1>

        <p className="max-w-2xl text-sm sm:text-base text-titanium-muted leading-relaxed">
          {t('subtitle')}
        </p>
      </section>

      {/* Available Pathways Section */}
      <section className="w-full max-w-7xl px-6 sm:px-8 py-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-white">
            {t('pathwaysHeading')}
          </h2>
          <p className="text-xs sm:text-sm text-titanium-muted">
            {t('pathwaysSubheading')}
          </p>
        </div>

        <div
          data-testid="contact-pathways-grid"
          className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto"
        >
          {pathways.map((pathway, index) => {
            const Icon = pathway.icon;
            return (
              <div
                key={index}
                data-testid={`pathway-card-${index}`}
                className="p-6 sm:p-8 border border-white/10 bg-obsidian-900/85 hover:border-racing-red/50 transition-all duration-300 shadow-luxury-card backdrop-blur-sm flex flex-col justify-between space-y-6 group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="h-12 w-12 border border-racing-red/40 bg-racing-red/10 flex items-center justify-center text-racing-red group-hover:bg-racing-red/20 transition-colors">
                      <Icon className="h-6 w-6" />
                    </div>
                    <Badge
                      variant="secondary"
                      className="text-[10px] tracking-wider uppercase bg-white/5 border-white/10 text-titanium-muted"
                    >
                      {pathway.badge}
                    </Badge>
                  </div>

                  <h3 className="text-xl font-bold text-white group-hover:text-chrome transition-colors">
                    {pathway.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
                    {pathway.description}
                  </p>

                  <div className="p-3 border border-white/5 bg-obsidian-950/60 flex items-start gap-2 text-[11px] text-titanium-muted leading-normal">
                    <Info className="h-3.5 w-3.5 text-racing-red shrink-0 mt-0.5" />
                    <span>{pathway.notice}</span>
                  </div>
                </div>

                <div className="pt-2">
                  <Link href={pathway.actionHref} className="w-full focus:outline-none">
                    <Button
                      variant={pathway.variant}
                      size="sm"
                      className="w-full text-xs font-semibold tracking-wider group/btn justify-between"
                    >
                      <span>{pathway.actionText}</span>
                      <ArrowIcon className="h-4 w-4 transition-transform group-hover/btn:translate-x-1 rtl:group-hover/btn:-translate-x-1" />
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Published Channel Transparency Notice Card */}
      <section className="w-full max-w-5xl px-6 sm:px-8 pt-8 space-y-6">
        <div
          data-testid="channel-transparency-card"
          className="border border-white/10 bg-obsidian-900/80 p-8 sm:p-10 shadow-luxury-card backdrop-blur-sm space-y-4"
        >
          <div className="flex items-center gap-2.5 text-white font-bold text-base sm:text-lg">
            <Lock className="h-5 w-5 text-racing-red shrink-0" />
            <h2>{t('transparencyCard.title')}</h2>
          </div>

          <div className="space-y-3 text-xs sm:text-sm text-titanium-muted leading-relaxed">
            <p>{t('transparencyCard.p1')}</p>
            <p>{t('transparencyCard.p2')}</p>
            <p className="text-[11px] text-titanium-muted/80 italic">
              {t('transparencyCard.p3')}
            </p>
          </div>
        </div>

        {/* Operational Notice Banner */}
        <div
          data-testid="operational-notice"
          className="border border-racing-red/30 bg-obsidian-950/80 p-6 flex items-start gap-3.5 text-xs text-titanium-muted leading-relaxed"
        >
          <ShieldAlert className="h-5 w-5 text-racing-red shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-semibold text-white">
              {t('operationalNotice.title')}
            </h4>
            <p>{t('operationalNotice.text')}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
