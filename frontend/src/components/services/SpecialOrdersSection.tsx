import React from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  Building2,
  FileCheck2,
  Clock,
  Layers,
  Sparkles,
  HelpCircle,
  AlertTriangle,
  Lock,
} from 'lucide-react';

interface SpecialOrdersSectionProps {
  locale: string;
}

export function SpecialOrdersSection({ locale }: SpecialOrdersSectionProps) {
  const t = useTranslations('servicesPage.specialOrders');
  const isRtl = locale === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const parameters = [
    { key: 'quantity', icon: Building2 },
    { key: 'makeModel', icon: Layers },
    { key: 'specs', icon: Sparkles },
    { key: 'budget', icon: HelpCircle },
    { key: 'timeline', icon: Clock },
    { key: 'alternatives', icon: FileCheck2 },
  ];

  const steps = [
    { num: '1', titleKey: 'step1Title', descKey: 'step1Desc' },
    { num: '2', titleKey: 'step2Title', descKey: 'step2Desc' },
    { num: '3', titleKey: 'step3Title', descKey: 'step3Desc' },
    { num: '4', titleKey: 'step4Title', descKey: 'step4Desc' },
  ];

  return (
    <section
      id="special-orders"
      data-testid="special-orders-section"
      className="w-full border-t border-white/10 pt-16 pb-20 relative overflow-hidden"
    >
      {/* Background Accent Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[450px] bg-gradient-to-r from-racing-red/10 via-transparent to-racing-red/5 blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-6 sm:px-8 space-y-14">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <Badge
            variant="default"
            className="px-4 py-1.5 text-xs tracking-widest border-racing-red/40 bg-racing-red/10 text-racing-red font-medium uppercase"
          >
            <Building2 className="h-3.5 w-3.5 mr-2 rtl:ml-2 rtl:mr-0 inline text-racing-red" />
            {t('badge')}
          </Badge>

          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
            <span className="metallic-silver-text">{t('title')}</span>
          </h2>

          <p className="text-sm sm:text-base text-titanium-muted leading-relaxed">
            {t('subtitle')}
          </p>
        </div>

        {/* Narrative Introduction */}
        <div className="max-w-4xl mx-auto border border-white/10 bg-obsidian-900/80 p-6 sm:p-8 text-xs sm:text-sm text-titanium-muted leading-relaxed backdrop-blur-sm shadow-luxury-card space-y-3">
          <p>{t('intro')}</p>
        </div>

        {/* Parameters Grid */}
        <div className="space-y-6">
          <div className="text-center max-w-2xl mx-auto">
            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              {t('scopeTitle')}
            </h3>
            <p className="mt-1 text-xs text-titanium-muted">
              {t('scopeDescription')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {parameters.map(({ key, icon: Icon }) => (
              <div
                key={key}
                className="p-5 border border-white/10 bg-obsidian-900/60 flex items-start gap-3.5 hover:border-racing-red/40 transition-colors"
              >
                <div className="h-9 w-9 shrink-0 border border-white/10 bg-obsidian-950 flex items-center justify-center text-racing-red">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-white leading-snug">
                    {t(`params.${key}` as any)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4-Step Process Flow */}
        <div className="space-y-6">
          <div className="text-center max-w-2xl mx-auto">
            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              {t('processTitle')}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map(({ num, titleKey, descKey }) => (
              <div
                key={num}
                className="p-6 border border-white/10 bg-obsidian-900/70 relative flex flex-col justify-between shadow-luxury-card"
              >
                <div className="space-y-3">
                  <div className="text-2xl font-black text-racing-red/70 font-mono">
                    0{num}
                  </div>
                  <h4 className="text-sm font-bold text-white">
                    {t(titleKey as any)}
                  </h4>
                  <p className="text-xs text-titanium-muted leading-relaxed">
                    {t(descKey as any)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Commercial Clarification Disclaimer Banner */}
        <div
          data-testid="special-orders-disclaimer"
          className="border border-racing-red/40 bg-obsidian-900/90 p-6 sm:p-8 space-y-3 shadow-glow-red/5 backdrop-blur-md"
        >
          <div className="flex items-center gap-2.5 text-racing-red font-bold text-xs sm:text-sm uppercase tracking-wider">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            <span>{t('disclaimerTitle')}</span>
          </div>
          <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
            {t('disclaimerText')}
          </p>
        </div>

        {/* Privacy & Confidentiality Advisory */}
        <div
          data-testid="special-orders-privacy"
          className="border border-white/10 bg-obsidian-950/70 p-5 flex items-start gap-3.5 text-xs text-titanium-muted leading-relaxed"
        >
          <Lock className="h-4 w-4 text-racing-red shrink-0 mt-0.5" />
          <span>{t('confidentialityNotice')}</span>
        </div>

        {/* Action Callout & Future Portal Notice */}
        <div className="text-center max-w-md mx-auto space-y-4 pt-2">
          <Link href="/#inquiries" className="inline-block w-full sm:w-auto focus:outline-none">
            <Button
              variant="primary"
              size="lg"
              className="w-full sm:w-auto shadow-glow-red group text-xs uppercase tracking-wider font-semibold"
            >
              <span>{t('action')}</span>
              <ArrowIcon className="h-4 w-4 ml-2 rtl:mr-2 rtl:ml-0 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </Button>
          </Link>
          <p className="text-[11px] text-titanium-muted/70 leading-normal">
            {t('futureNotice')}
          </p>
        </div>
      </div>
    </section>
  );
}
