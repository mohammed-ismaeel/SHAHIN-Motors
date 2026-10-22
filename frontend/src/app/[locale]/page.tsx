import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Compass,
  Layers,
  Sparkles,
  Server,
  CalendarCheck,
  MessageSquare,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

interface HomePageProps {
  params: {
    locale: string;
  };
}

export default function HomePage({ params: { locale } }: HomePageProps) {
  setRequestLocale(locale);
  const t = useTranslations('hero');
  const common = useTranslations('common');
  const arch = useTranslations('architecture');
  const isRtl = locale === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden">
      {/* Background Ambient Luxury Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[400px] bg-gradient-to-b from-gold/10 via-gold/5 to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Hero Section Foundation */}
      <section className="w-full max-w-7xl px-6 sm:px-8 pt-20 pb-16 text-center flex flex-col items-center">
        <Badge variant="default" className="mb-6 px-4 py-1.5 text-xs tracking-widest">
          <Sparkles className="h-3 w-3 mr-2 rtl:ml-2 rtl:mr-0 inline text-gold" />
          {t('badge')}
        </Badge>

        <h1 className="max-w-4xl text-4xl sm:text-6xl font-bold tracking-tight text-white mb-6 leading-tight">
          <span className="gold-gradient-text">{t('headline')}</span>
        </h1>

        <p className="max-w-2xl text-base sm:text-lg text-titanium-muted mb-10 leading-relaxed">
          {t('subheadline')}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 mb-16">
          <Button variant="primary" size="lg" className="group">
            {t('exploreInventory')}
            <ArrowIcon className="h-4 w-4 ml-2 rtl:mr-2 rtl:ml-0 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
          </Button>
          <Button variant="secondary" size="lg">
            {t('requestConsultation')}
          </Button>
        </div>

        {/* Phase 1 Foundation Architecture Panel */}
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 text-start">
          {/* Card 1: Modular Backend Monolith */}
          <Card className="glass-panel border-white/10 hover:border-gold/40">
            <CardHeader>
              <div className="flex items-center justify-between mb-2">
                <div className="p-2.5 bg-obsidian-900 border border-white/10">
                  <Server className="h-5 w-5 text-gold" />
                </div>
                <Badge variant="success">REST API</Badge>
              </div>
              <CardTitle className="text-base font-semibold text-white">
                NestJS Modular Backend
              </CardTitle>
              <CardDescription className="text-xs text-titanium-muted">
                PostgreSQL 16 &bull; Prisma ORM &bull; Swagger API
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-titanium-muted space-y-2">
              <p>Domain-driven modules ready for Phase 2 implementation:</p>
              <ul className="list-disc list-inside space-y-1 text-white/80 font-mono text-[11px]">
                <li>/api/v1/vehicles &mdash; Discovery & Filters</li>
                <li>/api/v1/brands &mdash; Manufacturer Catalogs</li>
                <li>/api/v1/inquiries &mdash; Lead Captures</li>
                <li>/api/v1/appointments &mdash; Test Drives</li>
              </ul>
            </CardContent>
          </Card>

          {/* Card 2: Internationalized Frontend */}
          <Card className="glass-panel border-white/10 hover:border-gold/40">
            <CardHeader>
              <div className="flex items-center justify-between mb-2">
                <div className="p-2.5 bg-obsidian-900 border border-white/10">
                  <Layers className="h-5 w-5 text-gold" />
                </div>
                <Badge variant="default">RTL & LTR</Badge>
              </div>
              <CardTitle className="text-base font-semibold text-white">
                Next.js 14 App Router
              </CardTitle>
              <CardDescription className="text-xs text-titanium-muted">
                next-intl &bull; Tailwind CSS &bull; Zod &bull; Vitest
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-titanium-muted space-y-2">
              <div className="flex justify-between py-1 border-b border-white/5">
                <span>{arch('localeState')}:</span>
                <span className="font-mono text-gold uppercase">{locale}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span>{arch('directionState')}:</span>
                <span className="font-mono text-gold uppercase">{isRtl ? 'RTL (Right-to-Left)' : 'LTR (Left-to-Right)'}</span>
              </div>
              <p className="pt-1 text-[11px] text-titanium-muted">
                Typography tailored dynamically with Inter for Latin scripts and Cairo for Arabic typography.
              </p>
            </CardContent>
          </Card>

          {/* Card 3: Quality & Security Foundations */}
          <Card className="glass-panel border-white/10 hover:border-gold/40">
            <CardHeader>
              <div className="flex items-center justify-between mb-2">
                <div className="p-2.5 bg-obsidian-900 border border-white/10">
                  <ShieldCheck className="h-5 w-5 text-emerald-400" />
                </div>
                <Badge variant="secondary">Configured</Badge>
              </div>
              <CardTitle className="text-base font-semibold text-white">
                Quality Gates
              </CardTitle>
              <CardDescription className="text-xs text-titanium-muted">
                Strict TypeScript &bull; Jest &bull; Supertest &bull; Playwright
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-titanium-muted space-y-2">
              <p>Tooling configured for both applications:</p>
              <ul className="list-disc list-inside space-y-1 text-white/80 font-mono text-[11px]">
                <li>Strict TypeScript typechecking</li>
                <li>ESLint + Prettier</li>
                <li>Unit, API integration and E2E tests</li>
                <li>Local PostgreSQL via Docker Compose</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
