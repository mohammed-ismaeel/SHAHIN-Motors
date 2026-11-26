import React, { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { QUERY_POLICIES } from '../../lib/queryClient';
import { useI18n } from '../../i18n/I18nContext';
import {
  Vehicle,
  VehicleStatus,
  AdminVehicleSortBy,
} from '../../types';
import { formatCurrency } from '../../lib/utils';
import { getOptimizedImageUrl } from '../../lib/media';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/skeletons';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../../components/ui/Table';
import { vehicleApi } from '../../api/vehicles';
import { VehicleFormModal } from './components/VehicleFormModal';
import { VehicleDetailsModal } from './components/VehicleDetailsModal';
import { DeleteVehicleDialog } from './components/DeleteVehicleDialog';
import { VehicleMediaModal } from './components/VehicleMediaModal';
import {
  Search,
  Plus,
  Car,
  ChevronLeft,
  ChevronRight,
  Eye,
  Edit2,
  Trash2,
  RefreshCw,
  Globe,
  EyeOff,
  Sparkles,
  AlertCircle,
  X,
  CheckCircle2,
  ImageIcon,
} from 'lucide-react';

export const VehiclesPage: React.FC = () => {
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();

  // Search & Filters state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [brandId, setBrandId] = useState('');
  const [status, setStatus] = useState<VehicleStatus | ''>('');
  const [publicationFilter, setPublicationFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [sortBy, setSortBy] = useState<AdminVehicleSortBy>('createdAt_desc');
  const [page, setPage] = useState(1);
  const limit = 10;

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [viewingVehicle, setViewingVehicle] = useState<Vehicle | null>(null);
  const [deletingVehicle, setDeletingVehicle] = useState<Vehicle | null>(null);
  const [mediaVehicle, setMediaVehicle] = useState<Vehicle | null>(null);

  // Toast notification
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Auto-dismiss toast
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Debounce search input (300ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Fetch Brands for dropdowns
  const { data: brands = [] } = useQuery({
    queryKey: ['admin-brands', 'select'],
    queryFn: ({ signal }) => vehicleApi.getBrands(signal),
    ...QUERY_POLICIES.dropdownList,
  });

  // Calculate publication filter boolean
  const isPublishedParam =
    publicationFilter === 'published' ? true : publicationFilter === 'draft' ? false : undefined;

  // Fetch Vehicles
  const {
    data: vehicleData,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: [
      'admin-vehicles',
      page,
      debouncedSearch,
      brandId,
      status,
      isPublishedParam,
      sortBy,
    ],
    queryFn: ({ signal }) =>
      vehicleApi.getVehicles({
        page,
        limit,
        search: debouncedSearch,
        brandId: brandId || undefined,
        status: status || undefined,
        isPublished: isPublishedParam,
        sortBy,
        signal,
      } as any),
    ...QUERY_POLICIES.catalogList,
  });

  const vehicles = vehicleData?.items || [];
  const meta = vehicleData?.meta || { total: 0, page: 1, limit: 10, totalPages: 1 };

  const showSuccessToast = (message: string) => {
    setToast({ type: 'success', text: message });
    queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard', 'overview'] });
    queryClient.invalidateQueries({ queryKey: ['vehicles', 'filter-list'] });
  };

  const showErrorToast = (message: string) => {
    setToast({ type: 'error', text: message });
  };

  // Quick toggle publication status
  const handleTogglePublish = async (v: Vehicle, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const newStatus = !v.isPublished;
      await vehicleApi.publishVehicle(v.id, newStatus);
      showSuccessToast(
        newStatus ? t('vehiclePublishedSuccess') : t('vehicleUnpublishedSuccess'),
      );
    } catch {
      showErrorToast(t('errorGeneric'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 ltr:right-6 rtl:left-6 z-50 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-lg shadow-2xl border text-xs font-medium text-white backdrop-blur-xl ${toast.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
              : 'bg-red-950/90 border-red-500/40 text-red-200'
              }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{toast.text}</span>
            <button
              onClick={() => setToast(null)}
              className="p-1 ltr:ml-2 rtl:mr-2 text-titanium-muted hover:text-white rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            {t('vehiclesTitle')}
          </h2>
          <p className="text-xs text-titanium-muted mt-0.5">
            {t('vehiclesSubtitle')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="gap-1.5"
            title={t('refresh')}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-racing-red' : ''}`} />
            <span className="hidden sm:inline">{t('refresh')}</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingVehicle(null);
              setIsFormModalOpen(true);
            }}
            className="gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{t('btnAddVehicle')}</span>
          </Button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <Card>
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-obsidian-900/60">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 absolute ltr:left-3 rtl:right-3 top-2.5 text-titanium-subtle" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('searchVehicles')}
              className="w-full ltr:pl-9 rtl:pr-9 pr-3 py-2 text-xs bg-obsidian-800 border border-white/15 rounded-md text-white placeholder:text-titanium-subtle focus:outline-none focus:ring-1 focus:ring-racing-red"
            />
          </div>

          {/* Brand Filter */}
          <div>
            <select
              value={brandId}
              onChange={(e) => {
                setBrandId(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-obsidian-800 border border-white/15 rounded-md text-white focus:outline-none focus:ring-1 focus:ring-racing-red cursor-pointer"
            >
              <option value="" className="bg-obsidian-900 text-white">
                {t('filterBrand')}
              </option>
              {brands.map((b) => (
                <option key={b.id} value={b.id} className="bg-obsidian-900 text-white">
                  {b.name}{!b.isPublished ? ' (Unpublished)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as VehicleStatus | '');
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-obsidian-800 border border-white/15 rounded-md text-white focus:outline-none focus:ring-1 focus:ring-racing-red cursor-pointer"
            >
              <option value="" className="bg-obsidian-900 text-white">
                {t('filterStatus')}
              </option>
              <option value="AVAILABLE" className="bg-obsidian-900 text-white">
                {t('statusAvailable')}
              </option>
              <option value="RESERVED" className="bg-obsidian-900 text-white">
                {t('statusReserved')}
              </option>
              <option value="SOLD" className="bg-obsidian-900 text-white">
                {t('statusSold')}
              </option>
            </select>
          </div>

          {/* Publication Filter */}
          <div>
            <select
              value={publicationFilter}
              onChange={(e) => {
                setPublicationFilter(e.target.value as 'all' | 'published' | 'draft');
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-obsidian-800 border border-white/15 rounded-md text-white focus:outline-none focus:ring-1 focus:ring-racing-red cursor-pointer"
            >
              <option value="all" className="bg-obsidian-900 text-white">
                {t('filterPublication')}
              </option>
              <option value="published" className="bg-obsidian-900 text-white">
                {t('visibilityPublished')}
              </option>
              <option value="draft" className="bg-obsidian-900 text-white">
                {t('visibilityDraft')}
              </option>
            </select>
          </div>

          {/* Safe Sorting Filter */}
          <div>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as AdminVehicleSortBy);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-obsidian-800 border border-white/15 rounded-md text-white focus:outline-none focus:ring-1 focus:ring-racing-red cursor-pointer"
            >
              <option value="createdAt_desc" className="bg-obsidian-900 text-white">
                {t('sortNewest')}
              </option>
              <option value="createdAt_asc" className="bg-obsidian-900 text-white">
                {t('sortOldest')}
              </option>
              <option value="price_desc" className="bg-obsidian-900 text-white">
                {t('sortPriceHigh')}
              </option>
              <option value="price_asc" className="bg-obsidian-900 text-white">
                {t('sortPriceLow')}
              </option>
              <option value="year_desc" className="bg-obsidian-900 text-white">
                {t('sortYearNew')}
              </option>
              <option value="year_asc" className="bg-obsidian-900 text-white">
                {t('sortYearOld')}
              </option>
              <option value="model_asc" className="bg-obsidian-900 text-white">
                {t('sortModelAsc')}
              </option>
              <option value="model_desc" className="bg-obsidian-900 text-white">
                {t('sortModelDesc')}
              </option>
            </select>
          </div>
        </div>
      </Card>

      {/* Error State */}
      {isError && (
        <Card>
          <div className="p-8 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-red-400 mx-auto" />
            <h4 className="text-sm font-semibold text-white">{t('errorLoadingVehicles')}</h4>
            <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t('btnRetry')}</span>
            </Button>
          </div>
        </Card>
      )}

      {/* Vehicles Table */}
      {!isError && (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('colVehicle')}</TableHead>
                <TableHead>{t('colBrand')}</TableHead>
                <TableHead>{t('colYear')}</TableHead>
                <TableHead>{t('colPrice')}</TableHead>
                <TableHead>{t('colStatus')}</TableHead>
                <TableHead>{t('colVisibility')}</TableHead>
                <TableHead className="text-right rtl:text-left">{t('colActions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                // Skeletons
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={`skeleton-${i}`}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Skeleton className="w-12 h-9 rounded" />
                        <div className="space-y-1.5">
                          <Skeleton className="w-28 h-3 rounded" />
                          <Skeleton className="w-16 h-2 rounded" />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><Skeleton className="w-20 h-3 rounded" /></TableCell>
                    <TableCell><Skeleton className="w-12 h-3 rounded" /></TableCell>
                    <TableCell><Skeleton className="w-20 h-3 rounded" /></TableCell>
                    <TableCell><Skeleton className="w-16 h-5 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="w-16 h-5 rounded-full" /></TableCell>
                    <TableCell className="text-right rtl:text-left">
                      <Skeleton className="w-20 h-7 rounded ltr:ml-auto rtl:mr-auto" />
                    </TableCell>
                  </TableRow>
                ))
              ) : vehicles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-xs text-titanium-muted">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Car className="w-8 h-8 text-titanium-subtle stroke-[1.5]" />
                      <p>{t('noVehiclesFound')}</p>
                      {(searchInput || brandId || status || publicationFilter !== 'all') && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSearchInput('');
                            setBrandId('');
                            setStatus('');
                            setPublicationFilter('all');
                          }}
                          className="text-racing-red hover:text-white text-xs mt-1"
                        >
                          Clear Filters
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                vehicles.map((v) => (
                  <TableRow
                    key={v.id}
                    onClick={() => setViewingVehicle(v)}
                    className="hover:bg-white/[0.02] cursor-pointer"
                  >
                    {/* Vehicle Thumbnail & Title */}
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-9 rounded bg-obsidian-850 overflow-hidden border border-white/15 shrink-0">
                          {v.primaryImage?.url || v.images?.[0]?.url ? (
                            <img
                              src={getOptimizedImageUrl(v.primaryImage?.url || v.images[0].url, 'thumb')}
                              alt={v.model}
                              crossOrigin="use-credentials"
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-titanium-subtle">
                              <Car className="w-4 h-4" />
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-white block text-xs">
                              {v.model}
                            </span>
                            {v.isFeatured && (
                              <span title={t('badgeFeatured')}>
                                <Sparkles className="w-3 h-3 text-racing-red shrink-0" />
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-titanium-muted mt-0.5">
                            {v.trim && <span>{v.trim}</span>}
                            {v.vin && (
                              <span className="font-mono text-[10px] bg-obsidian-800 px-1 rounded border border-white/10 text-chrome">
                                {v.vin}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    {/* Brand */}
                    <TableCell className="text-xs font-medium text-chrome">
                      {v.brand?.name}
                    </TableCell>

                    {/* Year & Mileage */}
                    <TableCell className="text-xs text-titanium-muted">
                      <div>{v.year}</div>
                      <div className="text-[10px] text-titanium-subtle">
                        {v.mileage.toLocaleString()} {v.mileageUnit}
                      </div>
                    </TableCell>

                    {/* Price */}
                    <TableCell className="text-xs font-semibold text-white">
                      {formatCurrency(v.price, v.currency, locale)}
                    </TableCell>

                    {/* Status Badge */}
                    <TableCell>
                      <Badge
                        variant={
                          v.status === 'AVAILABLE'
                            ? 'success'
                            : v.status === 'RESERVED'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {v.status === 'AVAILABLE'
                          ? t('statusAvailable')
                          : v.status === 'RESERVED'
                            ? t('statusReserved')
                            : t('statusSold')}
                      </Badge>
                    </TableCell>

                    {/* Visibility Badge */}
                    <TableCell>
                      <Badge variant={v.isPublished ? 'primary' : 'neutral'}>
                        {v.isPublished ? t('visibilityPublished') : t('visibilityDraft')}
                      </Badge>
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="text-right rtl:text-left">
                      <div
                        className="flex items-center justify-end rtl:justify-start gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {/* Publish/Unpublish Quick Toggle */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => handleTogglePublish(v, e)}
                          title={v.isPublished ? t('btnUnpublish') : t('btnPublish')}
                          className="p-1.5 text-titanium-muted hover:text-white"
                        >
                          {v.isPublished ? (
                            <Globe className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-titanium-subtle" />
                          )}
                        </Button>

                        {/* Media Gallery */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setMediaVehicle(v)}
                          title={t('btnManageMedia')}
                          className="p-1.5 text-titanium-muted hover:text-white"
                        >
                          <ImageIcon className="w-3.5 h-3.5 text-racing-red" />
                        </Button>

                        {/* View Details */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewingVehicle(v)}
                          title={t('btnViewDetails')}
                          className="p-1.5 text-titanium-muted hover:text-white"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>

                        {/* Edit */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingVehicle(v);
                            setIsFormModalOpen(true);
                          }}
                          title={t('btnEdit')}
                          className="p-1.5 text-titanium-muted hover:text-white"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>

                        {/* Delete */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingVehicle(v)}
                          title={t('btnDelete')}
                          className="p-1.5 text-titanium-muted hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {/* Pagination Footer */}
          {meta.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-white/10 flex items-center justify-between bg-obsidian-900/40">
              <span className="text-xs text-titanium-muted">
                {t('showingResults', {
                  from: (meta.page - 1) * meta.limit + 1,
                  to: Math.min(meta.page * meta.limit, meta.total),
                  total: meta.total,
                })}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                >
                  <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                </Button>
                <span className="text-xs font-medium text-white px-2">
                  {t('pageOf', { page: meta.page, pages: meta.totalPages })}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => Math.min(p + 1, meta.totalPages))}
                >
                  <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Add / Edit Vehicle Modal */}
      <VehicleFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingVehicle(null);
        }}
        onSuccess={showSuccessToast}
        initialData={editingVehicle}
        brands={brands}
      />

      {/* View Vehicle Details Modal */}
      <VehicleDetailsModal
        isOpen={!!viewingVehicle}
        onClose={() => setViewingVehicle(null)}
        vehicle={viewingVehicle}
        onManageMedia={(v) => {
          setViewingVehicle(null);
          setMediaVehicle(v);
        }}
        onEdit={(v) => {
          setViewingVehicle(null);
          setEditingVehicle(v);
          setIsFormModalOpen(true);
        }}
        onDelete={(v) => {
          setViewingVehicle(null);
          setDeletingVehicle(v);
        }}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteVehicleDialog
        isOpen={!!deletingVehicle}
        onClose={() => setDeletingVehicle(null)}
        vehicle={deletingVehicle}
        onSuccess={showSuccessToast}
      />

      {/* Vehicle Media Gallery Modal */}
      <VehicleMediaModal
        isOpen={!!mediaVehicle}
        onClose={() => setMediaVehicle(null)}
        vehicle={mediaVehicle}
        onSuccess={showSuccessToast}
      />
    </div>
  );
};
