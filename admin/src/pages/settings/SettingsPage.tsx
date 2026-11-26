import React, { useState } from 'react';
import { useI18n } from '../../i18n/I18nContext';
import { Card, CardHeader, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Info, Check } from 'lucide-react';
import { SettingsSkeleton } from '../../components/skeletons';

export interface SettingsPageProps {
  isLoading?: boolean;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ isLoading = false }) => {
  const { t, locale } = useI18n();

  const [isSaved, setIsSaved] = useState(false);

  // Initial Showroom Configuration (Reflects current website data)
  const [showroomName, setShowroomName] = useState('SHAHIN Motors');
  const [taglineEn, setTaglineEn] = useState('Luxury Automotive Showroom & VIP Dealer');
  const [taglineAr, setTaglineAr] = useState('صالة عرض السيارات الفاخرة وخدمات كبار الشخصيات');
  const [phone, setPhone] = useState('+971 4 000 0000');
  const [email, setEmail] = useState('concierge@ztrmotors.com');
  const [address, setAddress] = useState('Sheikh Zayed Road, Dubai, UAE');
  const [instagram, setInstagram] = useState('@shahinmotors');
  const [whatsapp, setWhatsapp] = useState('+971 50 000 0000');
  const [currency, setCurrency] = useState('USD');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  if (isLoading) {
    return <SettingsSkeleton isRtl={locale === 'ar'} />;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-white tracking-tight">
          {t('settingsTitle')}
        </h2>
        <p className="text-xs text-titanium-muted mt-0.5">
          {t('settingsSubtitle')}
        </p>
      </div>

      {/* Notice Banner */}
      <div className="p-4 bg-racing-red/10 border border-racing-red/30 rounded-lg flex items-start gap-3">
        <Info className="w-5 h-5 text-racing-red shrink-0 mt-0.5" />
        <div className="text-xs">
          <p className="font-semibold text-white">
            {locale === 'ar'
              ? 'تكوين الصالة الرقمية (المرحلة 2)'
              : 'Showroom Configuration (Phase 2 Preview)'}
          </p>
          <p className="text-titanium-muted mt-0.5 leading-relaxed">
            {t('settingsNotice')}
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Showroom Identity Card */}
        <Card>
          <CardHeader title={t('sectionShowroomInfo')} />
          <CardContent className="space-y-4">
            <Input
              id="showroomName"
              label={t('showroomNameLabel')}
              value={showroomName}
              onChange={(e) => setShowroomName(e.target.value)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="taglineEn"
                label={t('taglineLabel')}
                value={taglineEn}
                onChange={(e) => setTaglineEn(e.target.value)}
              />
              <Input
                id="taglineAr"
                label={t('taglineArLabel')}
                value={taglineAr}
                onChange={(e) => setTaglineAr(e.target.value)}
              />
            </div>
            <Input
              id="address"
              label={t('addressLabel')}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </CardContent>
        </Card>

        {/* Contact Information Card */}
        <Card>
          <CardHeader title={t('sectionContact')} />
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="email"
              type="email"
              label={t('emailSupportLabel')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              id="phone"
              label={t('phoneLabel')}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </CardContent>
        </Card>

        {/* Social & Regional Preferences */}
        <Card>
          <CardHeader title={t('sectionSocial')} />
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="instagram"
                label={t('instagramLabel')}
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
              />
              <Input
                id="whatsapp"
                label={t('whatsappLabel')}
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="currency"
                className="block text-xs font-semibold text-chrome uppercase tracking-wider mb-1.5"
              >
                {t('currencyLabel')}
              </label>
              <select
                id="currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-obsidian-800 border border-white/15 rounded-md text-white focus:outline-none focus:ring-1 focus:ring-racing-red cursor-pointer"
              >
                <option value="USD" className="bg-obsidian-900 text-white">USD ($) - United States Dollar</option>
                <option value="AED" className="bg-obsidian-900 text-white">AED (د.إ) - UAE Dirham</option>
                <option value="EUR" className="bg-obsidian-900 text-white">EUR (€) - Euro</option>
                <option value="GBP" className="bg-obsidian-900 text-white">GBP (£) - British Pound</option>
                <option value="SAR" className="bg-obsidian-900 text-white">SAR (ر.س) - Saudi Riyal</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex items-center justify-end gap-3">
          {isSaved && (
            <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>{t('savedNotice')}</span>
            </span>
          )}
          <Button type="submit" variant="primary" size="md">
            {t('btnSaveSettings')}
          </Button>
        </div>
      </form>
    </div>
  );
};
