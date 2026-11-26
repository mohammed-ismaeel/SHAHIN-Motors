import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * ChunkErrorBoundary catches chunk loading and runtime rendering errors,
 * providing a graceful recovery UI with manual retry and reload mechanisms.
 */
export class ChunkErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error for debugging while preserving user security
    console.error('ChunkErrorBoundary caught an error:', error.message, errorInfo);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  private handleReload = () => {
    try {
      sessionStorage.removeItem('admin_chunk_reload_lock');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  public override render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const isRtl = document.documentElement.dir === 'rtl';
      const isChunkError =
        (this.state.error && this.state.error.name === 'ChunkLoadError') ||
        /failed to fetch dynamically imported module/i.test(this.state.error?.message || '') ||
        /loading chunk/i.test(this.state.error?.message || '');

      return (
        <div
          role="alert"
          aria-live="assertive"
          className="min-h-[400px] flex items-center justify-center p-6 text-white w-full"
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          <div className="max-w-md w-full p-8 rounded-2xl bg-obsidian-900/90 border border-white/10 shadow-2xl backdrop-blur-md text-center space-y-6">
            <div className="w-14 h-14 rounded-2xl bg-racing-red/10 border border-racing-red/20 mx-auto flex items-center justify-center text-racing-red">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold tracking-tight text-white">
                {isRtl
                  ? isChunkError
                    ? 'يتوفر تحديث جديد للنظام'
                    : 'حدث خطأ أثناء تحميل الصفحة'
                  : isChunkError
                    ? 'Application Update Available'
                    : 'Unable to Load Page'}
              </h2>
              <p className="text-sm text-neutral-400 leading-relaxed">
                {isRtl
                  ? isChunkError
                    ? 'تم نشر إصدار محدث من لوحة التحكم أو انقطع الاتصال مؤقتاً. يرجى تحديث الصفحة لمتابعة العمل بأحدث إصدار.'
                    : 'واجه المتصفح مشكلة أثناء عرض محتويات هذا القسم. يرجى المحاولة مرة أخرى أو تحديث الصفحة.'
                  : isChunkError
                    ? 'A newer version of the dashboard is available or network connectivity was temporarily interrupted. Please reload the page to load the latest components.'
                    : 'An unexpected error occurred while loading this view. Please try again or refresh your browser.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-racing-red hover:bg-racing-red/90 text-white font-medium text-sm transition-all focus:outline-none focus:ring-2 focus:ring-racing-red/50 shadow-lg shadow-racing-red/20"
              >
                <RefreshCw className="w-4 h-4" />
                {isRtl ? 'إعادة تحميل الصفحة' : 'Reload Page'}
              </button>
              <button
                type="button"
                onClick={this.handleRetry}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-obsidian-800 hover:bg-obsidian-700 text-neutral-300 font-medium text-sm transition-all border border-white/5 focus:outline-none focus:ring-2 focus:ring-white/20"
              >
                {isRtl ? 'إعادة المحاولة' : 'Try Again'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
