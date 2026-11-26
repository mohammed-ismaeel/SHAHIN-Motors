import React, { useState, useRef } from 'react';
import { useI18n } from '../../../i18n/I18nContext';
import { Dialog } from '../../../components/ui/Dialog';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Vehicle, VehicleImage } from '../../../types';
import { vehicleApi } from '../../../api/vehicles';
import {
  UploadCloud,
  Star,
  Trash2,
  ArrowLeft,
  ArrowRight,
  ImageIcon,
  Loader2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import axios from 'axios';
import { getOptimizedImageUrl } from '../../../lib/media';

interface VehicleMediaModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle | null;
  onSuccess: (message: string) => void;
}

export const VehicleMediaModal: React.FC<VehicleMediaModalProps> = ({
  isOpen,
  onClose,
  vehicle,
  onSuccess,
}) => {
  const { t, locale } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [images, setImages] = useState<VehicleImage[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Synchronize vehicle images when opened or updated
  React.useEffect(() => {
    if (vehicle && isOpen) {
      setErrorMessage(null);
      setConfirmDeleteId(null);
      // Sort images: primary first, then sortOrder
      const sorted = [...(vehicle.images || [])].sort((a, b) => {
        if (a.isPrimary) return -1;
        if (b.isPrimary) return 1;
        return a.sortOrder - b.sortOrder;
      });
      setImages(sorted);
    }
  }, [vehicle, isOpen]);

  if (!vehicle) return null;

  // Handle file selection and upload
  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files ? Array.from(e.target.files) : [];
    if (selectedFiles.length === 0) return;

    try {
      setIsUploading(true);
      setErrorMessage(null);

      const uploaded = await vehicleApi.uploadImages(vehicle.id, selectedFiles);
      setImages((prev) => [...prev, ...uploaded]);
      onSuccess(t('imageUploadedSuccess'));

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setErrorMessage(err.response?.data?.error || err.response?.data?.message || t('errorGeneric'));
      } else {
        setErrorMessage(t('errorGeneric'));
      }
    } finally {
      setIsUploading(false);
    }
  };

  // Set selected image as primary
  const handleSetPrimary = async (imageId: string) => {
    try {
      setActionLoadingId(imageId);
      setErrorMessage(null);
      const updatedList = await vehicleApi.setPrimaryImage(vehicle.id, imageId);
      setImages(updatedList);
      onSuccess(t('primaryImageUpdated'));
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setErrorMessage(err.response?.data?.error || err.response?.data?.message || t('errorGeneric'));
      } else {
        setErrorMessage(t('errorGeneric'));
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  // Reorder images (move up / down)
  const handleMove = async (currentIndex: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    const reordered = [...images];
    const [moved] = reordered.splice(currentIndex, 1);
    reordered.splice(targetIndex, 0, moved);

    try {
      setActionLoadingId(moved.id);
      setErrorMessage(null);
      const updatedList = await vehicleApi.reorderImages(
        vehicle.id,
        reordered.map((img) => img.id),
      );
      setImages(updatedList);
      onSuccess(t('imagesReordered'));
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setErrorMessage(err.response?.data?.error || err.response?.data?.message || t('errorGeneric'));
      } else {
        setErrorMessage(t('errorGeneric'));
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  // Delete image
  const handleDelete = async (imageId: string) => {
    try {
      setActionLoadingId(imageId);
      setErrorMessage(null);
      await vehicleApi.deleteImage(vehicle.id, imageId);
      setImages((prev) => prev.filter((img) => img.id !== imageId));
      setConfirmDeleteId(null);
      onSuccess(t('imageDeletedSuccess'));
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setErrorMessage(err.response?.data?.error || err.response?.data?.message || t('errorGeneric'));
      } else {
        setErrorMessage(t('errorGeneric'));
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`${t('dialogManageMedia')} • ${vehicle.brand?.name} ${vehicle.model}`}
      description={`${t('totalImagesCount', { count: images.length })} • ${locale === 'ar' ? 'إدارة صور الكتالوج والمعرض' : 'Manage catalog gallery and showcase photography'}`}
      maxWidth="2xl"
      footer={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t('close')}
        </Button>
      }
    >
      <div className="space-y-6 text-white">
        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-lg text-red-200 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">{t('errorGeneric')}</span>
              <span>{errorMessage}</span>
            </div>
          </div>
        )}

        {/* Upload Dropzone */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-white/20 hover:border-racing-red/60 rounded-xl p-6 text-center cursor-pointer transition-all duration-200 bg-obsidian-850/60 hover:bg-obsidian-850 group"
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFilesSelected}
            disabled={isUploading}
            className="hidden"
          />

          <div className="flex flex-col items-center justify-center gap-2">
            <div className="w-12 h-12 rounded-full bg-white/5 group-hover:bg-racing-red/10 border border-white/10 group-hover:border-racing-red/40 flex items-center justify-center transition-colors">
              {isUploading ? (
                <Loader2 className="w-6 h-6 text-racing-red animate-spin" />
              ) : (
                <UploadCloud className="w-6 h-6 text-chrome group-hover:text-racing-red transition-colors" />
              )}
            </div>

            <div>
              <p className="text-sm font-semibold text-white">
                {isUploading ? t('uploadingImages') : t('dropImagesHere')}
              </p>
              <p className="text-xs text-titanium-muted mt-0.5">
                {t('uploadRestrictions')}
              </p>
            </div>
          </div>
        </div>

        {/* Gallery Grid */}
        {images.length === 0 ? (
          <div className="text-center py-10 border border-white/10 rounded-lg bg-obsidian-900/40 p-6">
            <ImageIcon className="w-10 h-10 text-titanium-subtle mx-auto mb-2 stroke-[1.5]" />
            <p className="text-xs text-titanium-muted max-w-sm mx-auto">
              {t('noImagesInGallery')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {images.map((img, index) => {
              const isDeleting = actionLoadingId === img.id;
              const isConfirmingDelete = confirmDeleteId === img.id;

              return (
                <div
                  key={img.id}
                  className={`relative rounded-lg overflow-hidden border bg-obsidian-850 group transition-all duration-200 ${
                    img.isPrimary
                      ? 'border-racing-red shadow-lg shadow-glow-red/20'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  {/* Image Aspect Box */}
                  <div className="h-40 w-full relative bg-black">
                    <img
                      src={getOptimizedImageUrl(img.url, 'medium')}
                      alt={img.altText || vehicle.model}
                      crossOrigin="use-credentials"
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />

                    {/* View Original Full Resolution Link */}
                    <a
                      href={img.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute top-2 ltr:right-2 rtl:left-2 p-1.5 rounded bg-black/60 hover:bg-black/80 text-titanium-subtle hover:text-white transition-colors"
                      title={locale === 'ar' ? 'عرض الصورة الأصلية بدقة كاملة' : 'View full-resolution original'}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    {/* Primary Badge */}
                    {img.isPrimary && (
                      <div className="absolute top-2 ltr:left-2 rtl:right-2">
                        <Badge variant="primary" className="text-[10px] gap-1 shadow-md">
                          <Star className="w-3 h-3 fill-racing-red text-racing-red" />
                          <span>{t('primaryImageBadge')}</span>
                        </Badge>
                      </div>
                    )}
                  </div>

                  {/* Actions Toolbar */}
                  <div className="p-2 bg-obsidian-900 border-t border-white/10 flex items-center justify-between text-xs">
                    {/* Primary Toggle */}
                    {!img.isPrimary ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSetPrimary(img.id)}
                        disabled={isDeleting}
                        className="text-[11px] p-1 gap-1 text-titanium-muted hover:text-racing-red"
                        title={t('setAsPrimary')}
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{t('setAsPrimary')}</span>
                      </Button>
                    ) : (
                      <span className="text-[10px] text-racing-red font-semibold uppercase tracking-wider px-1">
                        {t('primaryImageBadge')}
                      </span>
                    )}

                    <div className="flex items-center gap-1">
                      {/* Move Earlier */}
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={index === 0 || isDeleting}
                        onClick={() => handleMove(index, 'up')}
                        className="p-1 text-titanium-muted hover:text-white disabled:opacity-20"
                        title={t('reorderMoveUp')}
                      >
                        {locale === 'ar' ? (
                          <ArrowRight className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowLeft className="w-3.5 h-3.5" />
                        )}
                      </Button>

                      {/* Move Later */}
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={index === images.length - 1 || isDeleting}
                        onClick={() => handleMove(index, 'down')}
                        className="p-1 text-titanium-muted hover:text-white disabled:opacity-20"
                        title={t('reorderMoveDown')}
                      >
                        {locale === 'ar' ? (
                          <ArrowLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5" />
                        )}
                      </Button>

                      {/* Delete */}
                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1 animate-in fade-in duration-150">
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={isDeleting}
                            onClick={() => handleDelete(img.id)}
                            className="text-[10px] px-2 py-0.5"
                          >
                            {isDeleting ? <Loader2 className="w-3 h-3 animate-spin" /> : t('confirm')}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[10px] px-1 py-0.5 text-titanium-muted"
                          >
                            {t('cancel')}
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(img.id)}
                          className="p-1 text-titanium-muted hover:text-red-400"
                          title={t('btnDelete')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Dialog>
  );
};
