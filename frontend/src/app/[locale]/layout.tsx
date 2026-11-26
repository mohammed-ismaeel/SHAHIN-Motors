import type { Metadata } from 'next';
import { Inter, Cairo } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { Header } from '@/components/common/Header';
import { Footer } from '@/components/common/Footer';
import { getSiteUrl } from '@/lib/seo';
import '../globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const cairo = Cairo({
  subsets: ['arabic'],
  variable: '--font-cairo',
  display: 'swap',
});

export async function generateMetadata({
  params: { locale },
}: LocaleLayoutProps): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'common' });
  const siteUrl = getSiteUrl();

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${t('brandName')} | ${t('showroom')}`,
      template: `%s | ${t('brandName')}`,
    },
    description: t('tagline'),
    keywords: [
      'automotive showroom',
      'luxury cars',
      'suvs',
      'sedans',
      'family cars',
      'sports cars',
      'shahin motors',
      'شاهين موتورز',
      'syria automotive',
      'دمشق',
      'سيارات فاخرة',
    ],
    openGraph: {
      title: `${t('brandName')} | ${t('showroom')}`,
      description: t('tagline'),
      siteName: t('brandName'),
      locale: locale === 'ar' ? 'ar_SY' : 'en_US',
      type: 'website',
    },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: {
    locale: string;
  };
}

export default async function LocaleLayout({
  children,
  params: { locale },
}: LocaleLayoutProps) {
  if (!routing.locales.includes(locale as 'en' | 'ar')) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <html lang={locale} dir={dir} className="dark scroll-smooth">
      <body
        className={`min-h-screen bg-obsidian-950 text-white antialiased flex flex-col ${inter.variable} ${cairo.variable} ${locale === 'ar' ? 'font-arabic' : 'font-sans'}`}
      >
        <NextIntlClientProvider messages={messages} locale={locale}>
          <Header />
          <main className="flex-1 flex flex-col">{children}</main>
          <Footer />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
