import React, { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { QUERY_POLICIES } from '../../lib/queryClient';
import { useI18n } from '../../i18n/I18nContext';
import { Inquiry, InquiryStatus } from '../../types';
import { inquiriesApi } from '../../api/inquiries';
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
import { InquiryStatusBadge } from './components/InquiryStatusBadge';
import { InquiryDetailsModal } from './components/InquiryDetailsModal';
import { InquiryStatusModal } from './components/InquiryStatusModal';
import {
  Search,
  Filter,
  Calendar,
  Eye,
  Edit2,
  Car,
  Mail,
  Phone,
  RefreshCw,
  AlertCircle,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  X,
  CheckCircle2,
} from 'lucide-react';

export const InquiriesPage: React.FC = () => {
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();

  // Search and filter state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<InquiryStatus | 'ALL'>('ALL');
  const [vehicleIdFilter, setVehicleIdFilter] = useState<string>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'customerName' | 'status'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const limit = 10;

  // Modal state
  const [selectedInquiryForDetails, setSelectedInquiryForDetails] = useState<Inquiry | null>(null);
  const [selectedInquiryForStatus, setSelectedInquiryForStatus] = useState<Inquiry | null>(null);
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

  // Query Vehicles for filter dropdown
  const { data: vehiclesData } = useQuery({
    queryKey: ['vehicles', 'filter-list'],
    queryFn: ({ signal }) => vehicleApi.getVehicles({ limit: 100, signal } as any),
    ...QUERY_POLICIES.dropdownList,
  });

  // Query Inquiries
  const {
    data: inquiriesResponse,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: [
      'admin-inquiries',
      page,
      limit,
      debouncedSearch,
      statusFilter,
      vehicleIdFilter,
      startDate,
      endDate,
      sortBy,
      sortOrder,
    ],
    queryFn: ({ signal }) =>
      inquiriesApi.getInquiries({
        page,
        limit,
        search: debouncedSearch.trim() || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        vehicleId: vehicleIdFilter === 'ALL' ? undefined : vehicleIdFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        sortBy,
        sortOrder,
        signal,
      } as any),
    ...QUERY_POLICIES.operationalList,
  });

  const inquiries = inquiriesResponse?.items || [];
  const meta = inquiriesResponse?.meta || { total: 0, page: 1, limit, totalPages: 1 };
  const isRtl = locale === 'ar';

  const handleSort = (field: 'createdAt' | 'customerName' | 'status') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setPage(1);
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setVehicleIdFilter('ALL');
    setStartDate('');
    setEndDate('');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
  };

  const openDetails = (inquiry: Inquiry) => {
    setSelectedInquiryForDetails(inquiry);
    setIsDetailsOpen(true);
  };

  const openStatusModal = (inquiry: Inquiry) => {
    setSelectedInquiryForStatus(inquiry);
    setIsStatusOpen(true);
  };

  const handleStatusUpdated = (updated: Inquiry) => {
    setIsStatusOpen(false);
    queryClient.invalidateQueries({ queryKey: ['admin-inquiries'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard', 'overview'] });
    setToast({
      type: 'success',
      text: t('statusUpdatedSuccess'),
    });
    if (selectedInquiryForDetails?.id === updated.id) {
      setSelectedInquiryForDetails(updated);
    }
  };

  const handleNotesUpdated = (updated: Inquiry) => {
    queryClient.invalidateQueries({ queryKey: ['admin-inquiries'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard', 'overview'] });
    setToast({
      type: 'success',
      text: t('notesUpdatedSuccess'),
    });
    setSelectedInquiryForDetails(updated);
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
            <MessageSquare className="w-6 h-6 text-racing-red" />
            <span>{t('inquiriesTitle')}</span>
          </h1>
          <p className="text-xs text-titanium-muted mt-1">{t('inquiriesSubtitle')}</p>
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

      {/* Filters Card */}
      <Card className="p-4 bg-obsidian-900 border-white/10 space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-titanium-muted rtl:right-3 rtl:left-auto" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('searchInquiriesPlaceholder')}
              className="w-full pl-9 pr-3 py-2 bg-obsidian-850 border border-white/10 rounded-lg text-xs text-white placeholder:text-titanium-muted/60 focus:outline-none focus:border-racing-red/60 rtl:pl-3 rtl:pr-9"
            />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-titanium-muted rtl:right-3 rtl:left-auto" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as InquiryStatus | 'ALL');
                setPage(1);
              }}
              className="w-full pl-9 pr-8 py-2 bg-obsidian-850 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-racing-red/60 appearance-none rtl:pl-8 rtl:pr-9"
            >
              <option value="ALL" className="bg-obsidian-900 text-white">{t('filterAllStatus')}</option>
              <option value="PENDING" className="bg-obsidian-900 text-white">{t('statusPending')}</option>
              <option value="CONTACTED" className="bg-obsidian-900 text-white">{t('statusContacted')}</option>
              <option value="IN_PROGRESS" className="bg-obsidian-900 text-white">{t('statusInProgress')}</option>
              <option value="RESOLVED" className="bg-obsidian-900 text-white">{t('statusResolved')}</option>
              <option value="CLOSED" className="bg-obsidian-900 text-white">{t('statusClosed')}</option>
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
      ) : inquiries.length === 0 ? (
        <Card className="p-12 bg-obsidian-900 border-white/10 text-center space-y-3">
          <MessageSquare className="w-10 h-10 text-titanium-muted/40 mx-auto" />
          <h3 className="text-sm font-semibold text-white">{t('noInquiries')}</h3>
          <p className="text-xs text-titanium-muted max-w-sm mx-auto">
            {searchInput || statusFilter !== 'ALL' || vehicleIdFilter !== 'ALL' || startDate || endDate
              ? t('noInquiries')
              : t('inquiriesSubtitle')}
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
                  <TableHead className="text-xs font-semibold text-titanium-muted uppercase tracking-wider py-3">
                    {t('colContactMethod')}
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-titanium-muted uppercase tracking-wider py-3">
                    {t('colVehicleInterested')}
                  </TableHead>
                  <TableHead
                    className="cursor-pointer hover:text-white transition-colors text-xs font-semibold text-titanium-muted uppercase tracking-wider py-3"
                    onClick={() => handleSort('status')}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{t('colInquiryStatus')}</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer hover:text-white transition-colors text-xs font-semibold text-titanium-muted uppercase tracking-wider py-3"
                    onClick={() => handleSort('createdAt')}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{t('colDate')}</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right rtl:text-left text-xs font-semibold text-titanium-muted uppercase tracking-wider py-3">
                    {t('colInquiryActions')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-white/5">
                {inquiries.map((inquiry) => (
                  <TableRow key={inquiry.id} className="hover:bg-white/[0.02] transition-colors">
                    {/* Customer */}
                    <TableCell className="font-medium text-white py-3.5">
                      <div className="text-xs font-semibold text-white">{inquiry.customerName}</div>
                      {inquiry.notes && (
                        <div className="text-[11px] text-titanium-muted italic truncate max-w-xs mt-0.5">
                          {inquiry.notes}
                        </div>
                      )}
                    </TableCell>

                    {/* Contact Info */}
                    <TableCell className="py-3.5 text-xs text-titanium-muted">
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-titanium-muted shrink-0" />
                        <span className="truncate max-w-[170px] text-white/90">{inquiry.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 font-mono text-[11px]">
                        <Phone className="w-3.5 h-3.5 text-titanium-muted shrink-0" />
                        <span dir="ltr">{inquiry.phone}</span>
                      </div>
                    </TableCell>

                    {/* Vehicle */}
                    <TableCell className="py-3.5 text-xs">
                      {inquiry.vehicle ? (
                        <div className="flex items-center gap-2">
                          <Car className="w-3.5 h-3.5 text-racing-red shrink-0" />
                          <span className="font-semibold text-white">
                            {inquiry.vehicle.year} {inquiry.vehicle.brand?.name || ''}{' '}
                            {inquiry.vehicle.model}
                          </span>
                        </div>
                      ) : (
                        <span className="text-titanium-muted/60 text-[11px] italic">
                          {t('generalInquiry')}
                        </span>
                      )}
                    </TableCell>

                    {/* Status */}
                    <TableCell className="py-3.5">
                      <InquiryStatusBadge status={inquiry.status} />
                    </TableCell>

                    {/* Date */}
                    <TableCell className="py-3.5 text-xs text-titanium-muted whitespace-nowrap">
                      {new Date(inquiry.createdAt).toLocaleDateString(
                        locale === 'ar' ? 'ar-SA' : 'en-US',
                        {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        },
                      )}
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="py-3.5 text-right rtl:text-left whitespace-nowrap">
                      <div className="flex items-center justify-end rtl:justify-start gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openDetails(inquiry)}
                          className="h-8 w-8 p-0 text-titanium-muted hover:text-white hover:bg-white/10"
                          title={t('viewInquiryDetails')}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openStatusModal(inquiry)}
                          className="h-8 w-8 p-0 text-titanium-muted hover:text-racing-red hover:bg-racing-red/10"
                          title={t('changeStatus')}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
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

      {/* Inquiry Details Modal */}
      <InquiryDetailsModal
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        inquiry={selectedInquiryForDetails}
        onOpenStatusModal={(inquiry) => {
          setIsDetailsOpen(false);
          openStatusModal(inquiry);
        }}
        onNotesUpdated={handleNotesUpdated}
      />

      {/* Inquiry Status Modal */}
      <InquiryStatusModal
        isOpen={isStatusOpen}
        onClose={() => setIsStatusOpen(false)}
        inquiry={selectedInquiryForStatus}
        onSuccess={handleStatusUpdated}
      />
    </div>
  );
};

export default InquiriesPage;
