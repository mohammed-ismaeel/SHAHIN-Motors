import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { QUERY_POLICIES } from '../../lib/queryClient';
import { useI18n } from '../../i18n/I18nContext';
import { Brand } from '../../types';
import { brandsApi } from '../../api/brands';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Skeleton, SkeletonCircle } from '../../components/skeletons';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../../components/ui/Table';
import { BrandFormModal } from './components/BrandFormModal';
import { BrandDeleteModal } from './components/BrandDeleteModal';
import { BrandDetailsModal } from './components/BrandDetailsModal';
import {
  Search,
  Plus,
  Tag,
  Globe,
  ChevronLeft,
  ChevronRight,
  Eye,
  Edit2,
  Trash2,
  RefreshCw,
  EyeOff,
  AlertCircle,
  X,
  CheckCircle2,
  Car,
} from 'lucide-react';

export const BrandsPage: React.FC = () => {
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();

  // Search & Filter state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [publicationFilter, setPublicationFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [page, setPage] = useState(1);
  const limit = 10;

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [viewingBrand, setViewingBrand] = useState<Brand | null>(null);
  const [deletingBrand, setDeletingBrand] = useState<Brand | null>(null);

  // Toast state
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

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

  const isPublishedParam =
    publicationFilter === 'published' ? true : publicationFilter === 'draft' ? false : undefined;

  // Fetch Brands
  const {
    data: brandData,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['admin-brands', page, debouncedSearch, isPublishedParam],
    queryFn: ({ signal }) =>
      brandsApi.getBrands({
        page,
        limit,
        search: debouncedSearch || undefined,
        isPublished: isPublishedParam,
        sortBy: 'name',
        sortOrder: 'asc',
        signal,
      } as any),
    ...QUERY_POLICIES.catalogList,
  });

  const brands = brandData?.items || [];
  const meta = brandData?.meta || { total: 0, page: 1, limit, totalPages: 1 };

  // Quick toggle publication mutation
  const publishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      brandsApi.publishBrand(id, isPublished),
    onSuccess: (updatedBrand) => {
      queryClient.invalidateQueries({ queryKey: ['admin-brands'] });
      queryClient.invalidateQueries({ queryKey: ['brands'] });
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard', 'overview'] });
      setToast({
        type: 'success',
        text: updatedBrand.isPublished
          ? (locale === 'ar' ? 'تم نشر العلامة التجارية في المعرض' : 'Brand published to public catalog')
          : (locale === 'ar' ? 'تم تحويل العلامة التجارية إلى مسودة' : 'Brand reverted to draft status'),
      });
    },
    onError: (err: any) => {
      setToast({
        type: 'error',
        text: err?.response?.data?.message || err?.message || t('errorGeneric'),
      });
    },
  });

  const handleTogglePublish = (brand: Brand, e: React.MouseEvent) => {
    e.stopPropagation();
    publishMutation.mutate({ id: brand.id, isPublished: !brand.isPublished });
  };

  const showSuccessToast = (message: string) => {
    setToast({ type: 'success', text: message });
    queryClient.invalidateQueries({ queryKey: ['admin-brands'] });
    queryClient.invalidateQueries({ queryKey: ['brands'] });
    queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard', 'overview'] });
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 ltr:right-6 rtl:left-6 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-xl border text-xs font-medium transition-all duration-300 animate-in fade-in slide-in-from-bottom-2 ${toast.type === 'success'
            ? 'bg-emerald-950/90 border-emerald-500/30 text-emerald-200'
            : 'bg-red-950/90 border-red-500/30 text-red-200'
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
            className="ltr:ml-2 rtl:mr-2 p-0.5 hover:opacity-75"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            {t('brandsTitle')}
          </h2>
          <p className="text-xs text-titanium-muted mt-0.5">
            {t('brandsSubtitle')}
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
              setEditingBrand(null);
              setIsFormModalOpen(true);
            }}
            className="gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{t('btnAddBrand')}</span>
          </Button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <Card>
        <div className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-obsidian-900/60">
          {/* Search Input */}
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute ltr:left-3 rtl:right-3 top-2.5 text-titanium-subtle" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('searchBrands')}
              className="w-full ltr:pl-9 rtl:pr-9 pr-3 py-2 text-xs bg-obsidian-800 border border-white/15 rounded-md text-white placeholder:text-titanium-subtle focus:outline-none focus:ring-1 focus:ring-racing-red"
            />
          </div>

          {/* Publication Filter Buttons */}
          <div className="flex items-center gap-1.5 bg-obsidian-800 p-1 rounded-md border border-white/10 shrink-0">
            <button
              onClick={() => {
                setPublicationFilter('all');
                setPage(1);
              }}
              className={`px-3 py-1 text-xs rounded transition-colors ${publicationFilter === 'all'
                ? 'bg-racing-red text-white font-medium'
                : 'text-titanium-muted hover:text-white'
                }`}
            >
              {t('filterAllStatus')}
            </button>
            <button
              onClick={() => {
                setPublicationFilter('published');
                setPage(1);
              }}
              className={`px-3 py-1 text-xs rounded transition-colors ${publicationFilter === 'published'
                ? 'bg-racing-red text-white font-medium'
                : 'text-titanium-muted hover:text-white'
                }`}
            >
              {t('filterPublishedOnly')}
            </button>
            <button
              onClick={() => {
                setPublicationFilter('draft');
                setPage(1);
              }}
              className={`px-3 py-1 text-xs rounded transition-colors ${publicationFilter === 'draft'
                ? 'bg-racing-red text-white font-medium'
                : 'text-titanium-muted hover:text-white'
                }`}
            >
              {t('filterDraftOnly')}
            </button>
          </div>
        </div>
      </Card>

      {/* Error State */}
      {isError && (
        <Card className="p-8 text-center bg-red-950/20 border-red-500/30">
          <AlertCircle className="w-8 h-8 text-racing-red mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-white">
            {locale === 'ar' ? 'تعذر تحميل العلامات التجارية' : 'Failed to load manufacturers'}
          </h3>
          <p className="text-xs text-titanium-muted mt-1 max-w-sm mx-auto">
            {t('errorGeneric')}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="mt-4 gap-1.5 mx-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t('btnRetry')}</span>
          </Button>
        </Card>
      )}

      {/* Brands Table */}
      {!isError && (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('colBrandName')}</TableHead>
                <TableHead>{t('colCountry')}</TableHead>
                <TableHead>{t('colSlug')}</TableHead>
                <TableHead>{t('colVehicleCount')}</TableHead>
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
                        <SkeletonCircle size="w-10 h-10" className="rounded-lg" />
                        <div className="space-y-1.5">
                          <Skeleton className="w-28 h-3 rounded" />
                          <Skeleton className="w-16 h-2 rounded" />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><Skeleton className="w-20 h-3 rounded" /></TableCell>
                    <TableCell><Skeleton className="w-20 h-3 rounded" /></TableCell>
                    <TableCell><Skeleton className="w-14 h-5 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="w-16 h-5 rounded-full" /></TableCell>
                    <TableCell className="text-right rtl:text-left">
                      <Skeleton className="w-20 h-7 rounded ltr:ml-auto rtl:mr-auto" />
                    </TableCell>
                  </TableRow>
                ))
              ) : brands.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-xs text-titanium-muted">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Tag className="w-8 h-8 text-titanium-subtle stroke-[1.5]" />
                      <p>{t('noBrandsFound')}</p>
                      {(searchInput || publicationFilter !== 'all') && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSearchInput('');
                            setPublicationFilter('all');
                          }}
                          className="text-racing-red hover:text-white text-xs mt-1"
                        >
                          {locale === 'ar' ? 'إعادة ضبط الفلاتر' : 'Clear Filters'}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                brands.map((b) => (
                  <TableRow
                    key={b.id}
                    onClick={() => setViewingBrand(b)}
                    className="hover:bg-white/[0.02] cursor-pointer"
                  >
                    {/* Brand Logo & Name */}
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-obsidian-850 border border-white/15 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                          {b.logoUrl ? (
                            <img
                              src={b.logoUrl}
                              alt={b.name}
                              crossOrigin="use-credentials"
                              className="max-w-full max-h-full object-contain"
                            />
                          ) : (
                            <Tag className="w-4 h-4 text-titanium-subtle" />
                          )}
                        </div>
                        <div>
                          <span className="font-semibold text-white block text-xs">
                            {b.name}
                          </span>
                          {b.description && (
                            <span className="text-[11px] text-titanium-muted block truncate max-w-xs">
                              {b.description}
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* Country */}
                    <TableCell className="text-xs text-chrome">
                      <span className="inline-flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-titanium-subtle" />
                        <span>{b.country}</span>
                      </span>
                    </TableCell>

                    {/* Slug */}
                    <TableCell className="text-xs font-mono text-titanium-muted">
                      {b.slug}
                    </TableCell>

                    {/* Showroom Models Count */}
                    <TableCell>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-white">
                        <Car className="w-3.5 h-3.5 text-titanium-subtle" />
                        <span>{b._count?.vehicles ?? 0}</span>
                        <span className="font-normal text-titanium-muted text-[11px]">
                          {locale === 'ar' ? 'طراز' : 'models'}
                        </span>
                      </span>
                    </TableCell>

                    {/* Visibility */}
                    <TableCell>
                      <Badge variant={b.isPublished ? 'primary' : 'neutral'}>
                        {b.isPublished ? t('visibilityPublished') : t('visibilityDraft')}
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
                          onClick={(e) => handleTogglePublish(b, e)}
                          title={b.isPublished ? t('btnUnpublish') : t('btnPublish')}
                          className="p-1.5 text-titanium-muted hover:text-white"
                          disabled={publishMutation.isPending}
                        >
                          {b.isPublished ? (
                            <Globe className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-titanium-subtle" />
                          )}
                        </Button>

                        {/* View Details */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewingBrand(b)}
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
                            setEditingBrand(b);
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
                          onClick={() => setDeletingBrand(b)}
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

      {/* Add / Edit Brand Modal */}
      <BrandFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingBrand(null);
        }}
        brandToEdit={editingBrand}
        onSuccess={() => {
          showSuccessToast(
            editingBrand ? t('brandUpdatedSuccess') : t('brandCreatedSuccess'),
          );
        }}
      />

      {/* View Brand Details Modal */}
      <BrandDetailsModal
        isOpen={!!viewingBrand}
        onClose={() => setViewingBrand(null)}
        brand={viewingBrand}
        onEdit={(brand) => {
          setViewingBrand(null);
          setEditingBrand(brand);
          setIsFormModalOpen(true);
        }}
      />

      {/* Delete Brand Modal */}
      <BrandDeleteModal
        isOpen={!!deletingBrand}
        onClose={() => setDeletingBrand(null)}
        brand={deletingBrand}
        onSuccess={() => {
          showSuccessToast(t('brandDeletedSuccess'));
        }}
      />
    </div>
  );
};
