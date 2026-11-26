import React from 'react';
import { useLocation } from 'react-router-dom';
import { useI18n } from '../../i18n/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { Menu, Globe, Shield, User } from 'lucide-react';

interface HeaderProps {
  onOpenMobile: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobile }) => {
  const { t, locale, toggleLocale } = useI18n();
  const { user } = useAuth();
  const location = useLocation();

  // Compute breadcrumb title based on path
  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/' || path === '/dashboard') return t('navOverview');
    if (path.startsWith('/vehicles')) return t('navVehicles');
    if (path.startsWith('/brands')) return t('navBrands');
    if (path.startsWith('/inquiries')) return t('navInquiries');
    if (path.startsWith('/appointments')) return t('navAppointments');
    if (path.startsWith('/settings')) return t('navSettings');
    return t('brandName');
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-obsidian-950/90 backdrop-blur-md border-b border-white/10 flex items-center justify-between px-4 lg:px-8">
      {/* Left: Mobile Toggle & Page Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobile}
          className="lg:hidden p-2 rounded-md text-titanium-muted hover:text-white hover:bg-white/5 transition-colors"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-titanium-subtle hidden sm:inline uppercase tracking-wider">
            {t('brandName')} /
          </span>
          <h1 className="text-base font-bold text-white tracking-tight">
            {getPageTitle()}
          </h1>
        </div>
      </div>

      {/* Right: Quick actions, Language switcher, User info */}
      <div className="flex items-center gap-3">
        {/* Language Switcher Pill matching public site */}
        <button
          onClick={toggleLocale}
          className="inline-flex items-center gap-2 text-xs font-semibold text-chrome bg-obsidian-800 hover:bg-carbon-700 hover:text-white px-3 py-1.5 rounded-full border border-white/10 transition-colors"
          title={t('switchLang')}
        >
          <Globe className="w-3.5 h-3.5 text-racing-red" />
          <span>{locale === 'en' ? 'العربية' : 'English'}</span>
        </button>

        {/* User Status Badge */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-racing-red/10 border border-racing-red/30 rounded-full">
          <Shield className="w-3.5 h-3.5 text-racing-red" />
          <span className="text-xs font-semibold text-racing-red tracking-wide uppercase">
            {t('ownerRole')}
          </span>
        </div>

        <div className="w-8 h-8 rounded-full bg-obsidian-850 border border-white/15 text-white flex items-center justify-center font-bold text-xs uppercase shadow-sm">
          {user?.name ? user.name.slice(0, 2) : <User className="w-4 h-4 text-racing-red" />}
        </div>
      </div>
    </header>
  );
};
