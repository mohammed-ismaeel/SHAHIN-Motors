import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FaqAccordion, FaqItem } from '@/components/faq/FaqAccordion';
import { getAlternateUrls } from '@/lib/seo';
import {
  ChevronRight,
  ChevronLeft,
  HelpCircle,
  ArrowRight,
  ArrowLeft,
  MessageSquare,
} from 'lucide-react';

interface FaqPageProps {
  params: {
    locale: string;
  };
}

export async function generateMetadata({
  params: { locale },
}: FaqPageProps): Promise<Metadata> {
  const common = await getTranslations({ locale, namespace: 'common' });
  const t = await getTranslations({ locale, namespace: 'faq' });
  const alternates = getAlternateUrls('/faq', locale);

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

export default async function FaqPage({
  params: { locale },
}: FaqPageProps) {
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'faq' });
  const isRtl = locale === 'ar';
  const BreadcrumbChevron = isRtl ? ChevronLeft : ChevronRight;
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const faqItems: FaqItem[] = [
    { id: 'q1', question: t('items.q1'), answer: t('items.a1') },
    { id: 'q2', question: t('items.q2'), answer: t('items.a2') },
    { id: 'q3', question: t('items.q3'), answer: t('items.a3') },
    { id: 'q4', question: t('items.q4'), answer: t('items.a4') },
    { id: 'q5', question: t('items.q5'), answer: t('items.a5') },
    { id: 'q6', question: t('items.q6'), answer: t('items.a6') },
    { id: 'q7', question: t('items.q7'), answer: t('items.a7') },
    { id: 'q8', question: t('items.q8'), answer: t('items.a8') },
    { id: 'q9', question: t('items.q9'), answer: t('items.a9') },
    { id: 'q10', question: t('items.q10'), answer: t('items.a10') },
  ];

  return (
    <div
      data-testid="faq-page"
      className="relative flex flex-col items-center justify-center overflow-hidden bg-obsidian-950 text-white min-h-[70vh] pb-24"
    >
      {/* Background Studio Lighting Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[400px] bg-gradient-to-b from-racing-red/10 via-transparent to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="w-full max-w-5xl px-6 sm:px-8 pt-8 pb-4 flex items-center text-xs text-titanium-muted"
      >
        <Link
          href="/"
          className="hover:text-white transition-colors focus:outline-none focus:text-white"
        >
          {t('breadcrumbHome')}
        </Link>
        <BreadcrumbChevron className="h-3.5 w-3.5 mx-2 text-titanium-muted/60" />
        <span className="text-chrome font-semibold truncate">
          {t('breadcrumbFaq')}
        </span>
      </nav>

      {/* Hero Header */}
      <section className="w-full max-w-5xl px-6 sm:px-8 pt-8 sm:pt-14 pb-12 text-center flex flex-col items-center">
        <Badge
          variant="default"
          className="mb-4 px-4 py-1.5 text-xs tracking-widest border-racing-red/40 bg-racing-red/10 text-racing-red font-medium uppercase"
        >
          <HelpCircle className="h-3.5 w-3.5 mr-2 rtl:ml-2 rtl:mr-0 inline text-racing-red" />
          {t('badge')}
        </Badge>

        <h1 className="max-w-3xl text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-4 leading-tight">
          <span className="metallic-silver-text">{t('title')}</span>
        </h1>

        <p className="max-w-2xl text-sm sm:text-base text-titanium-muted leading-relaxed">
          {t('subtitle')}
        </p>
      </section>

      {/* FAQ Main Content */}
      <main className="w-full max-w-4xl px-6 sm:px-8 space-y-12">
        <FaqAccordion items={faqItems} locale={locale} />

        {/* Still Have Questions CTA Card */}
        <div
          data-testid="faq-cta-card"
          className="border border-white/10 bg-obsidian-900/90 p-8 sm:p-10 text-center space-y-4 shadow-luxury-card backdrop-blur-sm"
        >
          <div className="mx-auto h-12 w-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-racing-red">
            <MessageSquare className="h-6 w-6" />
          </div>

          <div className="space-y-1 max-w-lg mx-auto">
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {t('moreQuestionsTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
              {t('moreQuestionsSubtitle')}
            </p>
          </div>

          <div className="pt-2">
            <Link href="/#inquiries" className="inline-block focus:outline-none">
              <Button
                variant="primary"
                size="sm"
                className="shadow-glow-red group text-xs uppercase tracking-wider font-semibold"
              >
                <span>{t('moreQuestionsAction')}</span>
                <ArrowIcon className="h-4 w-4 ml-2 rtl:mr-2 rtl:ml-0 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
