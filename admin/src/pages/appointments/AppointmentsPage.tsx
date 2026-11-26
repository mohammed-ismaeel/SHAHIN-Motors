import React, { useState, useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { QUERY_POLICIES } from '../../lib/queryClient';
import { useI18n } from '../../i18n/I18nContext';
import { Appointment, AppointmentStatus, AppointmentType } from '../../types';
import { appointmentsApi } from '../../api/appointments';
import { vehicleApi } from '../../api/vehicles';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { DataTableSkeleton } from '../../components/skeletons';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../../components/ui/Table';
import { AppointmentStatusBadge } from './components/AppointmentStatusBadge';
import { AppointmentTypeBadge } from './components/AppointmentTypeBadge';
import { AppointmentDetailsModal } from './components/AppointmentDetailsModal';
import { AppointmentStatusModal } from './components/AppointmentStatusModal';
import {
  getDamascusTodayYmd,
  formatDamascusDate,
  isDamascusToday,
  isDamascusPast,
} from '../../utils/timezone';
import {
  Search,
  Filter,
  Calendar,
  Clock,
  Eye,
  Edit2,
  Car,
  RefreshCw,
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  X,
  CheckCircle2,
  Lock,
} from 'lucide-react';

type QuickViewTab = 'upcoming' | 'today' | 'past' | 'all';

export const AppointmentsPage: React.FC = () => {
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();

  // Quick View tab
  const [activeTab, setActiveTab] = useState<QuickViewTab>('upcoming');

  // Today string in Damascus (YYYY-MM-DD)
  const todayYmd = useMemo(() => {
    return getDamascusTodayYmd();
  }, []);

  // Search and filter state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'ALL'>('ALL');
  const [typeFilter, setTypeFilter] = useState<AppointmentType | 'ALL'>('ALL');
  const [vehicleIdFilter, setVehicleIdFilter] = useState<string>('ALL');
  const [startDate, setStartDate] = useState(todayYmd);
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'appointmentDate' | 'createdAt' | 'customerName' | 'status' | 'type'>('appointmentDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const limit = 10;

  // Modal state
  const [selectedAppointmentForDetails, setSelectedAppointmentForDetails] = useState<Appointment | null>(null);
  const [selectedAppointmentForStatus, setSelectedAppointmentForStatus] = useState<Appointment | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isStatusOpen, setIsStatusOpen] = useState(false);

  // Toast notification state
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Quick View Tab Handlers
  const handleTabChange = (tab: QuickViewTab) => {
    setActiveTab(tab);
    setPage(1);

    if (tab === 'upcoming') {
      setStartDate(todayYmd);
      setEndDate('');
      setSortBy('appointmentDate');
      setSortOrder('asc');
    } else if (tab === 'today') {
      setStartDate(todayYmd);
      setEndDate(todayYmd);
      setSortBy('appointmentDate');
      setSortOrder('asc');
    } else if (tab === 'past') {
      setStartDate('');
      setEndDate(todayYmd);
      setSortBy('appointmentDate');
      setSortOrder('desc');
    } else {
      // 'all'
      setStartDate('');
      setEndDate('');
      setSortBy('appointmentDate');
      setSortOrder('desc');
    }
  };


  // Query Vehicles for filter dropdown
  const { data: vehiclesData } = useQuery({
    queryKey: ['vehicles', 'filter-list'],
    queryFn: ({ signal }) => vehicleApi.getVehicles({ limit: 100, signal } as any),
    ...QUERY_POLICIES.dropdownList,
  });

  // Query Appointments
  const {
    data: appointmentsResponse,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: [
      'admin-appointments',
      page,
      limit,
      debouncedSearch,
      statusFilter,
      typeFilter,
      vehicleIdFilter,
      startDate,
      endDate,
      sortBy,
      sortOrder,
    ],
    queryFn: ({ signal }) =>
      appointmentsApi.getAppointments({
        page,
        limit,
        search: debouncedSearch.trim() || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        type: typeFilter === 'ALL' ? undefined : typeFilter,
        vehicleId: vehicleIdFilter === 'ALL' ? undefined : vehicleIdFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        sortBy,
        sortOrder,
        signal,
      } as any),
    ...QUERY_POLICIES.operationalList,
  });

  const appointments = appointmentsResponse?.items || [];
  const meta = appointmentsResponse?.meta || { total: 0, page: 1, limit, totalPages: 1 };
  const isRtl = locale === 'ar';

  const handleSort = (field: 'appointmentDate' | 'createdAt' | 'customerName' | 'status' | 'type') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder(field === 'appointmentDate' ? 'asc' : 'desc');
    }
    setPage(1);
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setTypeFilter('ALL');
    setVehicleIdFilter('ALL');
    setActiveTab('all');
    setStartDate('');
    setEndDate('');
    setSortBy('appointmentDate');
    setSortOrder('desc');
    setPage(1);
  };

  const openDetails = (apt: Appointment) => {
    setSelectedAppointmentForDetails(apt);
    setIsDetailsOpen(true);
  };

  const openStatusModal = (apt: Appointment) => {
    setSelectedAppointmentForStatus(apt);
    setIsStatusOpen(true);
  };

  const handleStatusUpdated = (updated: Appointment) => {
    setIsStatusOpen(false);
    queryClient.invalidateQueries({ queryKey: ['admin-appointments'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard', 'overview'] });
    setToast({
      type: 'success',
      text: t('appointmentStatusUpdatedSuccess'),
    });
    if (selectedAppointmentForDetails?.id === updated.id) {
      setSelectedAppointmentForDetails(updated);
    }
  };

  const handleNotesUpdated = (updated: Appointment) => {
    queryClient.invalidateQueries({ queryKey: ['admin-appointments'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard', 'overview'] });
    setToast({
      type: 'success',
      text: t('appointmentNotesUpdatedSuccess'),
    });
    setSelectedAppointmentForDetails(updated);
  };

  // Helper to check if scheduled date is today in Damascus
  const isScheduledToday = (dateStr: string) => {
    return isDamascusToday(dateStr);
  };

  // Helper to check if scheduled date is in the past in Damascus
  const isScheduledPast = (dateStr: string) => {
    return isDamascusPast(dateStr);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 ${isRtl ? 'left-6' : 'right-6'
            } z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg border shadow-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-2 ${toast.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
              : 'bg-red-950/90 border-red-500/40 text-red-200'
            }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span className="text-xs font-medium">{toast.text}</span>
          <button
            onClick={() => setToast(null)}
            className="p-1 rounded hover:bg-white/10 text-titanium-muted hover:text-white transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <CalendarDays className="w-6 h-6 text-racing-red" />
            <span>{t('appointmentsTitle')}</span>
          </h1>
          <p className="text-xs text-titanium-muted mt-1">{t('appointmentsSubtitle')}</p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="self-start sm:self-auto gap-2"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          <span>{t('refresh')}</span>
        </Button>
      </div>

      {/* Quick View Segmented Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-obsidian-900 border border-white/10 rounded-lg max-w-fit">
        <button
          type="button"
          onClick={() => handleTabChange('upcoming')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${activeTab === 'upcoming'
            ? 'bg-racing-red text-white shadow-sm'
            : 'text-titanium-muted hover:text-white hover:bg-white/5'
            }`}
        >
          {t('viewUpcoming')}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('today')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${activeTab === 'today'
            ? 'bg-racing-red text-white shadow-sm'
            : 'text-titanium-muted hover:text-white hover:bg-white/5'
            }`}
        >
          {t('viewToday')}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('past')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${activeTab === 'past'
            ? 'bg-racing-red text-white shadow-sm'
            : 'text-titanium-muted hover:text-white hover:bg-white/5'
            }`}
        >
          {t('viewPast')}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${activeTab === 'all'
            ? 'bg-racing-red text-white shadow-sm'
            : 'text-titanium-muted hover:text-white hover:bg-white/5'
            }`}
        >
          {t('viewAll')}
        </button>
      </div>

      {/* Filters Card */}
      <Card className="p-4 bg-obsidian-900 border-white/10 space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-titanium-muted rtl:right-3 rtl:left-auto" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('searchAppointmentsPlaceholder')}
              className="w-full pl-9 pr-3 py-2 bg-obsidian-850 border border-white/10 rounded-lg text-xs text-white placeholder:text-titanium-muted/60 focus:outline-none focus:border-racing-red/60 rtl:pl-3 rtl:pr-9"
            />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-titanium-muted rtl:right-3 rtl:left-auto" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as AppointmentStatus | 'ALL');
                setPage(1);
              }}
              className="w-full pl-9 pr-8 py-2 bg-obsidian-850 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-racing-red/60 appearance-none rtl:pl-8 rtl:pr-9"
            >
              <option value="ALL" className="bg-obsidian-900 text-white">{t('filterAllAppointmentStatuses')}</option>
              <option value="REQUESTED" className="bg-obsidian-900 text-white">{t('statusRequested')}</option>
              <option value="CONFIRMED" className="bg-obsidian-900 text-white">{t('statusConfirmed')}</option>
              <option value="COMPLETED" className="bg-obsidian-900 text-white">{t('statusCompleted')}</option>
              <option value="CANCELLED" className="bg-obsidian-900 text-white">{t('statusCancelled')}</option>
            </select>
          </div>

          {/* Type Filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-titanium-muted rtl:right-3 rtl:left-auto" />
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as AppointmentType | 'ALL');
                setPage(1);
              }}
              className="w-full pl-9 pr-8 py-2 bg-obsidian-850 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-racing-red/60 appearance-none rtl:pl-8 rtl:pr-9"
            >
              <option value="ALL" className="bg-obsidian-900 text-white">{t('filterAllTypes')}</option>
              <option value="TEST_DRIVE" className="bg-obsidian-900 text-white">{t('typeTestDrive')}</option>
              <option value="SHOWROOM_CONSULTATION" className="bg-obsidian-900 text-white">{t('typeShowroomConsultation')}</option>
              <option value="TRADE_IN_VALUATION" className="bg-obsidian-900 text-white">{t('typeTradeInValuation')}</option>
            </select>
          </div>

          {/* Vehicle Filter */}
          <div className="relative">
            <Car className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-titanium-muted rtl:right-3 rtl:left-auto" />
            <select
              value={vehicleIdFilter}
              onChange={(e) => {
                setVehicleIdFilter(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-8 py-2 bg-obsidian-850 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-racing-red/60 appearance-none rtl:pl-8 rtl:pr-9 truncate"
            >
              <option value="ALL" className="bg-obsidian-900 text-white">{t('allVehicles')}</option>
              {vehiclesData?.items?.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id} className="bg-obsidian-900 text-white">
                  {vehicle.year} {vehicle.brand?.name || ''} {vehicle.model}
                </option>
              ))}
            </select>
          </div>

          {/* Clear Filters Button */}
          <div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearFilters}
              className="w-full h-[34px] text-xs justify-center"
            >
              {t('clearFilters')}
            </Button>
          </div>
        </div>

        {/* Date Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-white/5">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-titanium-muted shrink-0" />
            <span className="text-[11px] text-titanium-muted shrink-0">{t('startDate')}:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setActiveTab('all');
                setPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-obsidian-850 border border-white/10 rounded-lg text-xs text-white [color-scheme:dark] focus:outline-none focus:border-racing-red/60"
            />
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-titanium-muted shrink-0" />
            <span className="text-[11px] text-titanium-muted shrink-0">{t('endDate')}:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setActiveTab('all');
                setPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-obsidian-850 border border-white/10 rounded-lg text-xs text-white [color-scheme:dark] focus:outline-none focus:border-racing-red/60"
            />
          </div>
        </div>
      </Card>

      {/* Main Table / State View */}
      {isLoading ? (
        <DataTableSkeleton columns={6} rows={5} hasToolbar={false} hasPagination={true} />
      ) : isError ? (
        <Card className="p-8 bg-obsidian-900 border-red-500/30 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
          <h3 className="text-sm font-semibold text-white">{t('errorGeneric')}</h3>
          <p className="text-xs text-titanium-muted max-w-sm mx-auto">
            {(error as Error)?.message || t('networkError')}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="mx-auto">
            {t('retry')}
          </Button>
        </Card>
      ) : appointments.length === 0 ? (
        <Card className="p-12 bg-obsidian-900 border-white/10 text-center space-y-3">
          <CalendarDays className="w-10 h-10 text-titanium-muted/40 mx-auto" />
          <h3 className="text-sm font-semibold text-white">{t('noAppointments')}</h3>
          <p className="text-xs text-titanium-muted max-w-sm mx-auto">
            {t('appointmentsSubtitle')}
          </p>
        </Card>
      ) : (
        <Card className="bg-obsidian-900 border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-white/10 bg-obsidian-850/60 hover:bg-transparent">
                  <TableHead
                    className="cursor-pointer hover:text-white transition-colors text-xs font-semibold text-titanium-muted uppercase tracking-wider py-3"
                    onClick={() => handleSort('customerName')}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{t('colCustomer')}</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer hover:text-white transition-colors text-xs font-semibold text-titanium-muted uppercase tracking-wider py-3"
                    onClick={() => handleSort('type')}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{t('colAppointmentType')}</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </div>
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-titanium-muted uppercase tracking-wider py-3">
                    {t('colVehicleInterested')}
                  </TableHead>
                  <TableHead
                    className="cursor-pointer hover:text-white transition-colors text-xs font-semibold text-titanium-muted uppercase tracking-wider py-3"
                    onClick={() => handleSort('appointmentDate')}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{t('colRequestedDate')}</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </div>
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-titanium-muted uppercase tracking-wider py-3">
                    {t('colTimeSlot')}
                  </TableHead>
                  <TableHead
                    className="cursor-pointer hover:text-white transition-colors text-xs font-semibold text-titanium-muted uppercase tracking-wider py-3"
                    onClick={() => handleSort('status')}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{t('colAppointmentStatus')}</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right rtl:text-left text-xs font-semibold text-titanium-muted uppercase tracking-wider py-3">
                    {t('colAppointmentActions')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-white/5">
                {appointments.map((appointment) => {
                  const isToday = isScheduledToday(appointment.appointmentDate);
                  const isPast = isScheduledPast(appointment.appointmentDate);

                  // Format scheduled date explicitly in Asia/Damascus
                  const formattedDate = formatDamascusDate(appointment.appointmentDate, locale, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    weekday: 'short',
                  });

                  return (
                    <TableRow
                      key={appointment.id}
                      className={`hover:bg-white/[0.02] transition-colors ${isToday ? 'bg-racing-red/[0.03]' : ''
                        }`}
                    >
                      {/* Customer */}
                      <TableCell className="font-medium text-white py-3.5">
                        <div className="text-xs font-semibold text-white">
                          {appointment.customerName}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[11px] text-titanium-muted truncate max-w-[150px]">
                            {appointment.email}
                          </span>
                          <span className="text-[11px] text-titanium-muted/40">·</span>
                          <span className="text-[11px] font-mono text-titanium-muted" dir="ltr">
                            {appointment.phone}
                          </span>
                        </div>
                        {appointment.internalNotes && (
                          <div className="flex items-center gap-1 text-[11px] text-amber-400/90 mt-1">
                            <Lock className="w-3 h-3 shrink-0" />
                            <span className="truncate max-w-xs">{appointment.internalNotes}</span>
                          </div>
                        )}
                      </TableCell>

                      {/* Visit Type */}
                      <TableCell className="py-3.5">
                        <AppointmentTypeBadge type={appointment.type} />
                      </TableCell>

                      {/* Vehicle */}
                      <TableCell className="py-3.5 text-xs">
                        {appointment.vehicle ? (
                          <div className="flex items-center gap-2">
                            <Car className="w-3.5 h-3.5 text-racing-red shrink-0" />
                            <span className="font-semibold text-white">
                              {appointment.vehicle.year} {appointment.vehicle.brand?.name || ''}{' '}
                              {appointment.vehicle.model}
                            </span>
                          </div>
                        ) : (
                          <span className="text-titanium-muted/60 text-[11px] italic">
                            {t('generalInquiry')}
                          </span>
                        )}
                      </TableCell>

                      {/* Scheduled Date */}
                      <TableCell className="py-3.5 text-xs whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className={isToday ? 'font-bold text-white' : 'text-neutral-300'}>
                            {formattedDate}
                          </span>
                          {isToday && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wider bg-racing-red text-white">
                              {t('badgeToday')}
                            </span>
                          )}
                          {!isToday && isPast && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-neutral-800 text-titanium-muted">
                              {t('badgePast')}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* Time Slot */}
                      <TableCell className="py-3.5 text-xs text-neutral-300 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-titanium-muted shrink-0" />
                          <span className="font-mono text-xs">{appointment.timeSlot}</span>
                        </div>
                      </TableCell>

                      {/* Status */}
                      <TableCell className="py-3.5">
                        <AppointmentStatusBadge status={appointment.status} />
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="py-3.5 text-right rtl:text-left whitespace-nowrap">
                        <div className="flex items-center justify-end rtl:justify-start gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openDetails(appointment)}
                            className="h-8 w-8 p-0 text-titanium-muted hover:text-white hover:bg-white/10"
                            title={t('viewAppointmentDetails')}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openStatusModal(appointment)}
                            className="h-8 w-8 p-0 text-titanium-muted hover:text-racing-red hover:bg-racing-red/10"
                            title={t('changeAppointmentStatus')}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {meta.total > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-white/10 bg-obsidian-850/40 text-xs text-titanium-muted">
              <div>
                <span>
                  {t('showingResults', {
                    from: (page - 1) * limit + 1,
                    to: Math.min(page * limit, meta.total),
                    total: meta.total,
                  })}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-7 px-2"
                >
                  {isRtl ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
                </Button>
                <span className="px-2 font-mono text-white text-xs">
                  {t('pageOf', { page, pages: meta.totalPages || 1 })}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  className="h-7 px-2"
                >
                  {isRtl ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Appointment Details Modal */}
      <AppointmentDetailsModal
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        appointment={selectedAppointmentForDetails}
        onOpenStatusModal={(apt) => {
          setIsDetailsOpen(false);
          openStatusModal(apt);
        }}
        onNotesUpdated={handleNotesUpdated}
      />

      {/* Appointment Status Modal */}
      <AppointmentStatusModal
        isOpen={isStatusOpen}
        onClose={() => setIsStatusOpen(false)}
        appointment={selectedAppointmentForStatus}
        onSuccess={handleStatusUpdated}
      />
    </div>
  );
};

export default AppointmentsPage;
