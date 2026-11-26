import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import { Button } from '../../components/ui/Button';
import { Eye, EyeOff, AlertCircle, Globe } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, isAuthenticated, isLoading: authLoading } = useAuth();
  const { t, locale, toggleLocale } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Redirect destination after successful login
  const from = (location.state as any)?.from?.pathname;
  const target = !from || from === '/login' ? '/' : from;

  // Auto-redirect if session is already active
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, authLoading, navigate, target]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage(t('fieldRequired'));
      return;
    }

    setIsLoading(true);
    try {
      await login(email.trim(), password);
      // Immediate automatic navigation upon verified login!
      navigate(target, { replace: true });
    } catch (err: any) {
      if (err.response?.status === 401) {
        setErrorMessage(t('invalidCredentials'));
      } else if (err.response?.status === 429) {
        setErrorMessage(
          locale === 'ar'
            ? 'تم حظر محاولات الدخول مؤقتاً لكثرة المحاولات. يرجى الانتظار دقيقة.'
            : 'Too many login attempts. Please wait 1 minute before retrying.',
        );
      } else {
        setErrorMessage(t('networkError'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative selection:bg-racing-red selection:text-white">
      {/* Top Language Toggle */}
      <div className="absolute top-6 right-6">
        <button
          onClick={toggleLocale}
          className="inline-flex items-center gap-2 text-xs font-semibold text-chrome hover:text-white bg-obsidian-850 px-3 py-1.5 rounded-full border border-white/10 hover:border-racing-red/50 transition-colors"
        >
          <Globe className="w-3.5 h-3.5 text-racing-red" />
          <span>{locale === 'en' ? 'العربية' : 'English'}</span>
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        {/* Genuine Brand Logo matching Public Website */}
        <div className="inline-flex items-center justify-center w-14 h-14 rounded border border-white/15 bg-black shadow-glow-red/20 mb-4 overflow-hidden">
          <img
            src="/brand/logo.png"
            alt="SHAHIN Motors Official Logo"
            className="w-full h-full object-contain"
          />
        </div>
        <h2 className="text-2xl font-bold tracking-widest text-white uppercase">
          {t('brandName')}
        </h2>
        <p className="mt-1 text-xs text-racing-red font-semibold tracking-wider uppercase">
          {t('brandTagline')}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-obsidian-900/90 backdrop-blur-md py-8 px-6 sm:px-10 shadow-luxury-card rounded-lg border border-white/10">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-white tracking-tight">
              {t('loginTitle')}
            </h3>
            <p className="text-xs text-titanium-muted mt-1">
              {t('loginSubtitle')}
            </p>
          </div>

          {errorMessage && (
            <div className="mb-5 p-3 rounded-md bg-red-950/60 border border-red-800/80 text-red-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-chrome uppercase tracking-wider mb-1.5"
              >
                {t('emailLabel')}
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('emailPlaceholder')}
                className="w-full px-3.5 py-2.5 text-sm bg-obsidian-800 border border-white/15 rounded-md text-white placeholder:text-titanium-subtle focus:outline-none focus:ring-1 focus:ring-racing-red focus:border-racing-red transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-chrome uppercase tracking-wider mb-1.5"
              >
                {t('passwordLabel')}
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('passwordPlaceholder')}
                  className="w-full px-3.5 py-2.5 text-sm bg-obsidian-800 border border-white/15 rounded-md text-white placeholder:text-titanium-subtle focus:outline-none focus:ring-1 focus:ring-racing-red focus:border-racing-red transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 ltr:right-0 rtl:left-0 px-3 flex items-center text-titanium-muted hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isLoading}
                className="w-full justify-center py-2.5 text-sm font-semibold tracking-wide"
              >
                {isLoading ? t('signingIn') : t('signInButton')}
              </Button>
            </div>
          </form>

          <div className="mt-6 border-t border-white/10 pt-4 text-center">
            <p className="text-[11px] text-titanium-subtle">
              {locale === 'ar'
                ? 'النظام مخصص حصرياً للموظفين وملاك صالة العرض المصرح لهم.'
                : 'Authorized showroom administration access only.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
