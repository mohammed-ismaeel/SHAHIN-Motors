import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { Header } from '@/components/common/Header';
import { Footer } from '@/components/common/Footer';
import '../globals.css';

export const metadata: Metadata = {
  title: 'ZTR Motors | Official Automotive Showroom',
  description: 'Premier automotive showroom presenting a comprehensive collection of luxury sedans, SUVs, family cars, and performance vehicles.',
  keywords: ['automotive showroom', 'luxury cars', 'suvs', 'sedans', 'family cars', 'sports cars', 'ztr motors', 'syria automotive'],
};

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
      <body className={`min-h-screen bg-obsidian-950 text-white antialiased flex flex-col ${locale === 'ar' ? 'font-arabic' : 'font-sans'}`}>
        <NextIntlClientProvider messages={messages} locale={locale}>
          <Header />
          <main className="flex-1 flex flex-col">{children}</main>
          <Footer />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
