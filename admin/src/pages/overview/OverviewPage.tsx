import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { getDashboardOverview } from '../../api/dashboard';
import { QUERY_POLICIES } from '../../lib/queryClient';
import { useI18n } from '../../i18n/I18nContext';
import { formatCurrency } from '../../lib/utils';
import { getOptimizedImageUrl } from '../../lib/media';
import { formatDamascusDate } from '../../utils/timezone';
import { Card, CardHeader, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { DashboardSkeleton } from '../../components/skeletons';
import { AppointmentStatusBadge } from '../appointments/components/AppointmentStatusBadge';
import { AppointmentTypeBadge } from '../appointments/components/AppointmentTypeBadge';
import { InquiryStatusBadge } from '../inquiries/components/InquiryStatusBadge';
import {
  Car,
  Tag,
  Mail,
  CheckCircle,
  Clock,
  ArrowRight,
  ArrowUpRight,
  RefreshCw,
  AlertCircle,
  FileText,
  CalendarDays,
  Sparkles,
  Layers,
} from 'lucide-react';

export const OverviewPage: React.FC = () => {
  const { t, locale } = useI18n();
  const navigate = useNavigate();

  // Query consolidated executive overview data
  const {
    data: overview,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['admin', 'dashboard', 'overview'],
    queryFn: ({ signal }) => getDashboardOverview(signal),
    ...QUERY_POLICIES.overview,
  });

  const kpis = overview?.kpis;
  const upcomingAppointments = overview?.upcomingAppointments || [];
  const recentInquiries = overview?.recentInquiries || [];
  const snapshot = overview?.inventorySnapshot;
  const recentVehicles = snapshot?.recentVehicles || [];
  const brandsDistribution = snapshot?.brandsDistribution || [];

  // Helper to format appointment date strictly in Asia/Damascus
  const formatUtcDate = (isoString: string) => {
    return formatDamascusDate(isoString, locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Helper to format creation dates
  const formatLocalDate = (isoString: string) => {
    try {
      return new Date(isoString).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US', {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return isoString;
    }
  };

  if (isLoading && !overview) {
    return <DashboardSkeleton isRtl={locale === 'ar'} />;
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-racing-red" />
            <span>{t('overviewTitle')}</span>
          </h2>
          <p className="text-xs text-titanium-muted mt-0.5">{t('overviewSubtitle')}</p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="gap-2 text-xs self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-racing-red' : ''}`} />
          <span>{t('refresh')}</span>
        </Button>
      </div>

      {/* Error State */}
      {isError && (
        <Card className="p-6 bg-obsidian-900 border-red-500/30 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
          <h3 className="text-sm font-semibold text-white">{t('errorGeneric')}</h3>
          <p className="text-xs text-titanium-muted max-w-sm mx-auto">
            {(error as Error)?.message || t('networkError')}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="mx-auto">
            {t('retry')}
          </Button>
        </Card>
      )}

      {/* KPI Metrics Grid (8 Primary Metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Total Vehicles */}
        <Card className="border-l-4 border-l-racing-red bg-obsidian-900/90 border border-white/10 hover:border-racing-red/40 transition-all">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider truncate">
                {t('statTotalVehicles')}
              </p>
              <h3 className="text-2xl font-bold text-white mt-1">
                {isLoading ? (
                  <div className="h-7 w-14 bg-white/10 rounded animate-pulse" />
                ) : (
                  kpis?.totalVehicles ?? 0
                )}
              </h3>
              <p className="text-[11px] text-titanium-muted mt-1 truncate">
                <span className="text-emerald-400 font-semibold">{kpis?.publishedVehicles ?? 0}</span>{' '}
                {t('visibilityPublished')}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-racing-red/10 border border-racing-red/30 flex items-center justify-center text-racing-red shrink-0">
              <Car className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* 2. Published Vehicles */}
        <Card className="border-l-4 border-l-emerald-500 bg-obsidian-900/90 border border-white/10 hover:border-emerald-500/40 transition-all">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider truncate">
                {t('statPublishedVehicles')}
              </p>
              <h3 className="text-2xl font-bold text-emerald-400 mt-1">
                {isLoading ? (
                  <div className="h-7 w-14 bg-white/10 rounded animate-pulse" />
                ) : (
                  kpis?.publishedVehicles ?? 0
                )}
              </h3>
              <p className="text-[11px] text-emerald-400/80 mt-1 flex items-center gap-1 truncate">
                <CheckCircle className="w-3 h-3 shrink-0" />
                <span>{locale === 'ar' ? 'متاح للجمهور' : 'Live in public showroom'}</span>
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <CheckCircle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* 3. Draft / Unpublished Vehicles */}
        <Card className="border-l-4 border-l-amber-500 bg-obsidian-900/90 border border-white/10 hover:border-amber-500/40 transition-all">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider truncate">
                {t('statDraftVehicles')}
              </p>
              <h3 className="text-2xl font-bold text-amber-400 mt-1">
                {isLoading ? (
                  <div className="h-7 w-14 bg-white/10 rounded animate-pulse" />
                ) : (
                  kpis?.draftVehicles ?? 0
                )}
              </h3>
              <p className="text-[11px] text-amber-400/80 mt-1 flex items-center gap-1 truncate">
                <Clock className="w-3 h-3 shrink-0" />
                <span>{locale === 'ar' ? 'بانتظار النشر' : 'Pending showroom release'}</span>
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* 4. Total Brands & Published Brands */}
        <Card className="border-l-4 border-l-chrome-silver bg-obsidian-900/90 border border-white/10 hover:border-chrome/40 transition-all">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider truncate">
                {t('statTotalBrands')}
              </p>
              <h3 className="text-2xl font-bold text-white mt-1">
                {isLoading ? (
                  <div className="h-7 w-14 bg-white/10 rounded animate-pulse" />
                ) : (
                  kpis?.totalBrands ?? 0
                )}
              </h3>
              <p className="text-[11px] text-titanium-muted mt-1 truncate">
                <span className="text-emerald-400 font-semibold">{kpis?.publishedBrands ?? 0}</span>{' '}
                {t('statPublishedBrands')}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-obsidian-800 border border-white/15 flex items-center justify-center text-chrome shrink-0">
              <Tag className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* 5. Pending Inquiries */}
        <Card
          onClick={() => navigate('/inquiries')}
          className="border-l-4 border-l-sky-500 bg-obsidian-900/90 border border-white/10 hover:border-sky-500/50 cursor-pointer transition-all group"
        >
          <CardContent className="p-4 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider truncate group-hover:text-white transition-colors">
                {t('statPendingInquiries')}
              </p>
              <h3 className="text-2xl font-bold text-sky-400 mt-1">
                {isLoading ? (
                  <div className="h-7 w-14 bg-white/10 rounded animate-pulse" />
                ) : (
                  kpis?.pendingInquiries ?? 0
                )}
              </h3>
              <p className="text-[11px] text-sky-400/80 mt-1 flex items-center gap-1 truncate">
                <span>{locale === 'ar' ? 'يتطلب متابعة سريعة' : 'Requires client outreach'}</span>
                <ArrowRight className="w-3 h-3 ltr:inline rtl:rotate-180" />
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400 group-hover:bg-sky-500 group-hover:text-white transition-all shrink-0">
              <Mail className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* 6. Requested Appointments */}
        <Card
          onClick={() => navigate('/appointments')}
          className="border-l-4 border-l-purple-500 bg-obsidian-900/90 border border-white/10 hover:border-purple-500/50 cursor-pointer transition-all group"
        >
          <CardContent className="p-4 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider truncate group-hover:text-white transition-colors">
                {t('statRequestedAppointments')}
              </p>
              <h3 className="text-2xl font-bold text-purple-400 mt-1">
                {isLoading ? (
                  <div className="h-7 w-14 bg-white/10 rounded animate-pulse" />
                ) : (
                  kpis?.requestedAppointments ?? 0
                )}
              </h3>
              <p className="text-[11px] text-purple-400/80 mt-1 flex items-center gap-1 truncate">
                <span>{locale === 'ar' ? 'بانتظار تأكيد الصالة' : 'Awaiting confirmation'}</span>
                <ArrowRight className="w-3 h-3 ltr:inline rtl:rotate-180" />
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:bg-purple-500 group-hover:text-white transition-all shrink-0">
              <CalendarDays className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* 7. Confirmed Appointments */}
        <Card
          onClick={() => navigate('/appointments')}
          className="border-l-4 border-l-emerald-400 bg-obsidian-900/90 border border-white/10 hover:border-emerald-400/50 cursor-pointer transition-all group"
        >
          <CardContent className="p-4 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider truncate group-hover:text-white transition-colors">
                {t('statConfirmedAppointments')}
              </p>
              <h3 className="text-2xl font-bold text-white mt-1">
                {isLoading ? (
                  <div className="h-7 w-14 bg-white/10 rounded animate-pulse" />
                ) : (
                  kpis?.confirmedAppointments ?? 0
                )}
              </h3>
              <p className="text-[11px] text-emerald-400 font-medium mt-1 truncate">
                {locale === 'ar' ? 'حجوزات جاهزة للاستقبال' : 'Confirmed client visits'}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-all shrink-0">
              <CheckCircle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* 8. Today's Appointments Spotlight */}
        <Card
          onClick={() => navigate('/appointments')}
          className="border-l-4 border-l-rose-500 bg-obsidian-900/90 border border-white/10 hover:border-rose-500/50 cursor-pointer transition-all group"
        >
          <CardContent className="p-4 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-titanium-muted uppercase tracking-wider truncate group-hover:text-white transition-colors">
                {t('statTodayAppointments')}
              </p>
              <h3 className="text-2xl font-bold text-rose-400 mt-1">
                {isLoading ? (
                  <div className="h-7 w-14 bg-white/10 rounded animate-pulse" />
                ) : (
                  kpis?.todayAppointments ?? 0
                )}
              </h3>
              <p className="text-[11px] text-titanium-muted mt-1 truncate">
                <span className="text-white font-semibold">{kpis?.upcomingAppointments ?? 0}</span>{' '}
                {t('statUpcomingAppointments')}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 group-hover:bg-rose-500 group-hover:text-white transition-all shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Operations Grid: Upcoming Appointments + Recent Inquiries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appointments Overview (Next 5 Upcoming) */}
        <Card className="bg-obsidian-900/90 border-white/10">
          <CardHeader
            title={t('appointmentsOverviewTitle')}
            subtitle={`${kpis?.upcomingAppointments ?? 0} ${t('statUpcomingAppointments')}`}
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/appointments')}
                className="gap-1.5 text-xs h-7 px-2.5"
              >
                <span>{t('viewAllAppointments')}</span>
                <ArrowRight className="w-3.5 h-3.5 ltr:inline rtl:rotate-180" />
              </Button>
            }
          />
          <div className="divide-y divide-white/5">
            {isLoading ? (
              <div className="p-8 space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-12 bg-white/5 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : upcomingAppointments.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <CalendarDays className="w-8 h-8 text-titanium-muted/40 mx-auto" />
                <p className="text-xs text-titanium-muted">{t('noUpcomingAppointments')}</p>
              </div>
            ) : (
              upcomingAppointments.map((appt) => (
                <div
                  key={appt.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-white truncate">
                        {appt.customerName}
                      </span>
                      <AppointmentTypeBadge type={appt.type} />
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-titanium-muted">
                      {appt.vehicle ? (
                        <span className="truncate">
                          {appt.vehicle.brandName} {appt.vehicle.model} ({appt.vehicle.year})
                        </span>
                      ) : (
                        <span className="italic">{t('generalInquiry')}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center sm:flex-col sm:items-end justify-between gap-1.5 shrink-0">
                    <div className="text-[11px] font-mono text-neutral-300 flex items-center gap-1.5">
                      <span className="text-racing-red font-semibold">
                        {formatUtcDate(appt.appointmentDate)}
                      </span>
                      <span className="text-titanium-muted">·</span>
                      <span className="text-titanium-muted">{appt.timeSlot}</span>
                    </div>
                    <AppointmentStatusBadge status={appt.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Recent Inquiries (5 Most Recent) */}
        <Card className="bg-obsidian-900/90 border-white/10">
          <CardHeader
            title={t('recentInquiriesTitle')}
            subtitle={`${kpis?.pendingInquiries ?? 0} ${t('statPendingInquiries')}`}
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/inquiries')}
                className="gap-1.5 text-xs h-7 px-2.5"
              >
                <span>{t('viewAllInquiries')}</span>
                <ArrowRight className="w-3.5 h-3.5 ltr:inline rtl:rotate-180" />
              </Button>
            }
          />
          <div className="divide-y divide-white/5">
            {isLoading ? (
              <div className="p-8 space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-12 bg-white/5 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : recentInquiries.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Mail className="w-8 h-8 text-titanium-muted/40 mx-auto" />
                <p className="text-xs text-titanium-muted">{t('noRecentInquiries')}</p>
              </div>
            ) : (
              recentInquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-white truncate">
                        {inq.customerName}
                      </span>
                      <span className="text-[11px] text-titanium-muted truncate max-w-[160px]">
                        {inq.email}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-titanium-muted">
                      {inq.vehicle ? (
                        <span className="text-chrome truncate">
                          {inq.vehicle.brandName} {inq.vehicle.model}
                        </span>
                      ) : (
                        <span className="text-titanium-muted/80 italic">{t('generalInquiry')}</span>
                      )}
                      <span className="text-titanium-muted/40">·</span>
                      <span className="font-mono text-[10px]" dir="ltr">
                        {inq.phone}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center sm:flex-col sm:items-end justify-between gap-1.5 shrink-0">
                    <span className="text-[10px] text-titanium-muted">
                      {formatLocalDate(inq.createdAt)}
                    </span>
                    <InquiryStatusBadge status={inq.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Inventory Snapshot & Quick Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Inventory Snapshot (Left 2 Columns) */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-obsidian-900/90 border-white/10">
            <CardHeader
              title={t('inventorySnapshotTitle')}
              subtitle={t('inventorySnapshotSubtitle')}
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/vehicles')}
                  className="gap-1.5 text-xs h-7 px-2.5"
                >
                  <span>{t('viewAllVehicles')}</span>
                  <ArrowRight className="w-3.5 h-3.5 ltr:inline rtl:rotate-180" />
                </Button>
              }
            />

            <CardContent className="p-4 space-y-5">
              {/* Publication Meter Bar */}
              <div className="p-3.5 rounded-lg bg-obsidian-850 border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-racing-red" />
                    <span>{t('publishedVsDraft')}</span>
                  </span>
                  <span className="text-titanium-muted font-mono">
                    {kpis?.totalVehicles ?? 0} {t('statTotalVehicles')}
                  </span>
                </div>

                {/* Visual Ratio Bar */}
                {kpis && kpis.totalVehicles > 0 ? (
                  <div className="space-y-1.5">
                    <div className="h-2.5 w-full bg-obsidian-950 rounded-full overflow-hidden flex">
                      <div
                        style={{
                          width: `${(kpis.publishedVehicles / kpis.totalVehicles) * 100}%`,
                        }}
                        className="bg-emerald-500 h-full transition-all duration-500"
                        title={`${kpis.publishedVehicles} Published`}
                      />
                      <div
                        style={{
                          width: `${(kpis.draftVehicles / kpis.totalVehicles) * 100}%`,
                        }}
                        className="bg-amber-500 h-full transition-all duration-500"
                        title={`${kpis.draftVehicles} Draft`}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-titanium-muted">
                      <span className="flex items-center gap-1 text-emerald-400">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                        <span>
                          {kpis.publishedVehicles} {t('visibilityPublished')} (
                          {Math.round((kpis.publishedVehicles / kpis.totalVehicles) * 100)}%)
                        </span>
                      </span>
                      <span className="flex items-center gap-1 text-amber-400">
                        <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                        <span>
                          {kpis.draftVehicles} {t('statDraftVehicles')} (
                          {Math.round((kpis.draftVehicles / kpis.totalVehicles) * 100)}%)
                        </span>
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-titanium-muted italic">{t('noVehiclesFound')}</p>
                )}
              </div>

              {/* Manufacturers Distribution Chips */}
              {brandsDistribution.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-titanium-muted uppercase tracking-wider">
                    {t('vehiclesByBrand')}
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {brandsDistribution.map((brand) => (
                      <div
                        key={brand.id}
                        className="p-2.5 rounded-lg bg-obsidian-850/60 border border-white/5 flex items-center justify-between"
                      >
                        <span className="text-xs font-medium text-white truncate">
                          {brand.name}
                        </span>
                        <span className="text-xs font-mono font-semibold text-racing-red bg-racing-red/10 px-2 py-0.5 rounded">
                          {brand.vehicleCount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recently Added Models */}
              <div className="space-y-2.5 pt-2 border-t border-white/5">
                <h4 className="text-xs font-semibold text-titanium-muted uppercase tracking-wider">
                  {t('recentlyAddedVehicles')}
                </h4>

                <div className="divide-y divide-white/5">
                  {recentVehicles.length === 0 ? (
                    <p className="text-xs text-titanium-muted italic py-3">
                      {t('noVehiclesFound')}
                    </p>
                  ) : (
                    recentVehicles.map((veh) => (
                      <div
                        key={veh.id}
                        className="py-2.5 flex items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-9 rounded bg-obsidian-800 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
                            {veh.primaryImageUrl ? (
                              <img
                                src={getOptimizedImageUrl(veh.primaryImageUrl, 'thumb')}
                                alt={veh.model}
                                crossOrigin="use-credentials"
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                            ) : (
                              <Car className="w-4 h-4 text-titanium-muted/40" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <h5 className="text-xs font-semibold text-white truncate">
                              {veh.brandName} {veh.model}
                            </h5>
                            <span className="text-[10px] text-titanium-muted font-mono">
                              {veh.year}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs font-mono font-bold text-white">
                            {formatCurrency(veh.price, veh.currency, locale)}
                          </span>
                          <Badge variant={veh.isPublished ? 'success' : 'neutral'}>
                            {veh.isPublished ? t('visibilityPublished') : t('visibilityDraft')}
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Operations Sidebar (Right Column) */}
        <div className="space-y-6">
          <Card className="bg-obsidian-900/90 border-white/10">
            <CardHeader title={t('quickActions')} />
            <CardContent className="p-4 space-y-3">
              {/* Add Vehicle */}
              <button
                type="button"
                onClick={() => navigate('/vehicles')}
                className="w-full flex items-center justify-between p-3 rounded-lg border border-white/10 bg-obsidian-850/60 hover:border-racing-red/60 hover:bg-white/[0.04] transition-all text-left rtl:text-right group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-md bg-obsidian-800 text-titanium-muted group-hover:bg-racing-red group-hover:text-white transition-colors">
                    <Car className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-semibold text-white">{t('actionAddVehicle')}</h5>
                    <p className="text-[11px] text-titanium-muted">{t('actionAddVehicleDesc')}</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-titanium-subtle group-hover:text-racing-red transition-colors shrink-0" />
              </button>

              {/* Add Brand */}
              <button
                type="button"
                onClick={() => navigate('/brands')}
                className="w-full flex items-center justify-between p-3 rounded-lg border border-white/10 bg-obsidian-850/60 hover:border-racing-red/60 hover:bg-white/[0.04] transition-all text-left rtl:text-right group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-md bg-obsidian-800 text-titanium-muted group-hover:bg-racing-red group-hover:text-white transition-colors">
                    <Tag className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-semibold text-white">{t('actionAddBrand')}</h5>
                    <p className="text-[11px] text-titanium-muted">{t('actionAddBrandDesc')}</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-titanium-subtle group-hover:text-racing-red transition-colors shrink-0" />
              </button>

              {/* View Inquiries */}
              <button
                type="button"
                onClick={() => navigate('/inquiries')}
                className="w-full flex items-center justify-between p-3 rounded-lg border border-white/10 bg-obsidian-850/60 hover:border-racing-red/60 hover:bg-white/[0.04] transition-all text-left rtl:text-right group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-md bg-obsidian-800 text-titanium-muted group-hover:bg-racing-red group-hover:text-white transition-colors">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-semibold text-white">{t('actionViewInquiries')}</h5>
                    <p className="text-[11px] text-titanium-muted">{t('actionViewInquiriesDesc')}</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-titanium-subtle group-hover:text-racing-red transition-colors shrink-0" />
              </button>

              {/* View Appointments */}
              <button
                type="button"
                onClick={() => navigate('/appointments')}
                className="w-full flex items-center justify-between p-3 rounded-lg border border-white/10 bg-obsidian-850/60 hover:border-racing-red/60 hover:bg-white/[0.04] transition-all text-left rtl:text-right group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-md bg-obsidian-800 text-titanium-muted group-hover:bg-racing-red group-hover:text-white transition-colors">
                    <CalendarDays className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-semibold text-white">{t('actionViewAppointments')}</h5>
                    <p className="text-[11px] text-titanium-muted">
                      {t('actionViewAppointmentsDesc')}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-titanium-subtle group-hover:text-racing-red transition-colors shrink-0" />
              </button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
