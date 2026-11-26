import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getAlternateUrls } from '@/lib/seo';
import {
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Shield,
  Search,
  Eye,
  Lock,
  Compass,
  Scale,
  CheckCircle2,
  FileCheck2,
  CalendarCheck2,
  ArrowRight,
  ArrowLeft,
  Layers,
  Car,
  Headphones,
} from 'lucide-react';

interface AboutPageProps {
  params: {
    locale: string;
  };
}

export async function generateMetadata({
  params: { locale },
}: AboutPageProps): Promise<Metadata> {
  const common = await getTranslations({ locale, namespace: 'common' });
  const t = await getTranslations({ locale, namespace: 'about' });
  const alternates = getAlternateUrls('/about', locale);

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

export default async function AboutPage({
  params: { locale },
}: AboutPageProps) {
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'about' });
  const isRtl = locale === 'ar';
  const BreadcrumbChevron = isRtl ? ChevronLeft : ChevronRight;
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const approachItems = [
    {
      title: t('approach1Title'),
      desc: t('approach1Desc'),
      icon: Search,
    },
    {
      title: t('approach2Title'),
      desc: t('approach2Desc'),
      icon: Compass,
    },
    {
      title: t('approach3Title'),
      desc: t('approach3Desc'),
      icon: Eye,
    },
    {
      title: t('approach4Title'),
      desc: t('approach4Desc'),
      icon: Lock,
    },
  ];

  const principles = [
    {
      title: t('principle1Title'),
      desc: t('principle1Desc'),
      icon: CheckCircle2,
    },
    {
      title: t('principle2Title'),
      desc: t('principle2Desc'),
      icon: Shield,
    },
    {
      title: t('principle3Title'),
      desc: t('principle3Desc'),
      icon: Sparkles,
    },
    {
      title: t('principle4Title'),
      desc: t('principle4Desc'),
      icon: Scale,
    },
  ];

  const journeySteps = [
    {
      num: t('step1Num'),
      title: t('step1Title'),
      desc: t('step1Desc'),
      icon: Car,
    },
    {
      num: t('step2Num'),
      title: t('step2Title'),
      desc: t('step2Desc'),
      icon: FileCheck2,
    },
    {
      num: t('step3Num'),
      title: t('step3Title'),
      desc: t('step3Desc'),
      icon: Headphones,
    },
    {
      num: t('step4Num'),
      title: t('step4Title'),
      desc: t('step4Desc'),
      icon: CalendarCheck2,
    },
  ];

  return (
    <div
      data-testid="about-page"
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
          {t('breadcrumbAbout')}
        </span>
      </nav>

      {/* 1. Hero / Brand Introduction */}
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

        <p className="max-w-3xl text-sm sm:text-base text-titanium-muted leading-relaxed">
          {t('subtitle')}
        </p>
      </section>

      {/* 2. Showroom Philosophy */}
      <section className="w-full max-w-5xl px-6 sm:px-8 py-8">
        <div className="border border-white/10 bg-obsidian-900/80 p-8 sm:p-12 shadow-luxury-card backdrop-blur-sm space-y-5">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            {t('introHeading')}
          </h2>
          <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
            {t('introParagraph1')}
          </p>
          <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
            {t('introParagraph2')}
          </p>
        </div>
      </section>

      {/* 3. Our Customer-Centric Approach */}
      <section className="w-full max-w-7xl px-6 sm:px-8 py-12 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-white">
            {t('approachHeading')}
          </h2>
          <p className="text-xs sm:text-sm text-titanium-muted">
            {t('approachSubheading')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {approachItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="p-6 border border-white/10 bg-obsidian-900/60 hover:border-racing-red/40 transition-all duration-300 shadow-luxury-card flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="h-11 w-11 border border-racing-red/40 bg-racing-red/10 flex items-center justify-center text-racing-red">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs text-titanium-muted leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Our Principles */}
      <section className="w-full max-w-7xl px-6 sm:px-8 py-12 space-y-8 border-t border-white/5">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-white">
            {t('principlesHeading')}
          </h2>
          <p className="text-xs sm:text-sm text-titanium-muted">
            {t('principlesSubheading')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {principles.map((principle, idx) => {
            const Icon = principle.icon;
            return (
              <div
                key={idx}
                className="p-6 sm:p-8 border border-white/10 bg-obsidian-900/70 hover:border-racing-red/40 transition-colors shadow-luxury-card flex items-start gap-4"
              >
                <div className="h-10 w-10 shrink-0 border border-white/10 bg-obsidian-950 flex items-center justify-center text-racing-red">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-white">
                    {principle.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
                    {principle.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. The Acquisition Journey */}
      <section className="w-full max-w-7xl px-6 sm:px-8 py-12 space-y-8 border-t border-white/5">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-white">
            {t('journeyHeading')}
          </h2>
          <p className="text-xs sm:text-sm text-titanium-muted">
            {t('journeySubheading')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {journeySteps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={idx}
                className="p-6 border border-white/10 bg-obsidian-900/80 shadow-luxury-card flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-2xl font-black text-racing-red/70">
                      {step.num}
                    </span>
                    <Icon className="h-5 w-5 text-titanium-muted/60" />
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {step.title}
                  </h3>
                  <p className="text-xs text-titanium-muted leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Strategic Calls to Action */}
      <section className="w-full max-w-5xl px-6 sm:px-8 pt-8">
        <div className="border border-white/10 bg-obsidian-900/90 p-8 sm:p-12 text-center space-y-6 shadow-luxury-card backdrop-blur-sm">
          <div className="space-y-2 max-w-xl mx-auto">
            <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-white">
              {t('ctaHeading')}
            </h2>
            <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
              {t('ctaSubheading')}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/inventory" className="focus:outline-none">
              <Button variant="primary" size="sm" className="shadow-glow-red text-xs">
                <span>{t('ctaExplore')}</span>
                <ArrowIcon className="h-4 w-4 ml-1.5 rtl:mr-1.5 rtl:ml-0" />
              </Button>
            </Link>
            <Link href="/brands" className="focus:outline-none">
              <Button variant="secondary" size="sm" className="text-xs">
                <Layers className="h-3.5 w-3.5 mr-1.5 rtl:ml-1.5 rtl:mr-0 inline" />
                <span>{t('ctaBrands')}</span>
              </Button>
            </Link>
            <Link href="/services" className="focus:outline-none">
              <Button variant="outline" size="sm" className="text-xs">
                <span>{t('ctaServices')}</span>
              </Button>
            </Link>
            <Link href="/contact" className="focus:outline-none">
              <Button variant="secondary" size="sm" className="text-xs">
                <span>{t('ctaContact')}</span>
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
