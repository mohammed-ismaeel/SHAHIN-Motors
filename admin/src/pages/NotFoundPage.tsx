import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useI18n } from '../i18n/I18nContext';
import { Compass } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const { locale } = useI18n();

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center p-6 text-white">
      <div className="w-16 h-16 rounded-2xl bg-racing-red/10 border border-racing-red/30 flex items-center justify-center text-racing-red mb-4 shadow-glow-red/20">
        <Compass className="w-8 h-8" />
      </div>
      <h2 className="text-3xl font-bold text-white tracking-tight">404</h2>
      <p className="text-xs text-titanium-muted mt-2 max-w-sm">
        {locale === 'ar'
          ? 'الصفحة المطلوبة غير موجودة في لوحة التحكم الإدارية.'
          : 'The administrative page you requested was not found.'}
      </p>
      <div className="mt-6">
        <Button variant="primary" size="sm" onClick={() => navigate('/')}>
          {locale === 'ar' ? 'العودة للرئيسية' : 'Return to Overview'}
        </Button>
      </div>
    </div>
  );
};
