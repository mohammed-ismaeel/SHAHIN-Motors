import React, { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { brandsApi } from '../../../api/brands';
import { Brand } from '../../../types';
import { useI18n } from '../../../i18n/I18nContext';
import { Dialog } from '../../../components/ui/Dialog';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import {
  Wand2,
  Upload,
  Image as ImageIcon,
  AlertTriangle,
  Loader2,
  Trash2,
} from 'lucide-react';

const brandSchema = z.object({
  name: z.string().min(1, 'Manufacturer name is required').max(100),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must consist of lowercase letters, numbers, and hyphens only'),
  country: z.string().min(1, 'Country of origin is required').max(100),
  description: z.string().max(2000).optional().nullable(),
  isPublished: z.boolean(),
});

type BrandFormData = z.infer<typeof brandSchema>;

interface BrandFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  brandToEdit?: Brand | null;
  onSuccess?: () => void;
}

export const BrandFormModal: React.FC<BrandFormModalProps> = ({
  isOpen,
  onClose,
  brandToEdit,
  onSuccess,
}) => {
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isEditMode = Boolean(brandToEdit);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<BrandFormData>({
    resolver: zodResolver(brandSchema),
    defaultValues: {
      name: '',
      slug: '',
      country: '',
      description: '',
      isPublished: true,
    },
  });

  const watchedName = watch('name');

  // Reset or populate form when opening
  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
      setSelectedFile(null);

      if (brandToEdit) {
        reset({
          name: brandToEdit.name,
          slug: brandToEdit.slug,
          country: brandToEdit.country,
          description: brandToEdit.description || '',
          isPublished: brandToEdit.isPublished,
        });
        setPreviewUrl(brandToEdit.logoUrl || null);
      } else {
        reset({
          name: '',
          slug: '',
          country: '',
          description: '',
          isPublished: true,
        });
        setPreviewUrl(null);
      }
    }
  }, [isOpen, brandToEdit, reset]);

  // Handle local file selection for logo
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleRemoveLogo = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Auto-slugify generator
  const handleAutoSlug = () => {
    if (watchedName) {
      const autoSlug = watchedName
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      setValue('slug', autoSlug, { shouldValidate: true });
    }
  };

  // TanStack Mutation for Create/Update
  const mutation = useMutation({
    mutationFn: async (data: BrandFormData) => {
      setErrorMessage(null);

      let savedBrand: Brand;
      if (isEditMode && brandToEdit) {
        savedBrand = await brandsApi.updateBrand(brandToEdit.id, {
          name: data.name,
          slug: data.slug,
          country: data.country,
          description: data.description || undefined,
          isPublished: data.isPublished,
        });
      } else {
        savedBrand = await brandsApi.createBrand({
          name: data.name,
          slug: data.slug,
          country: data.country,
          description: data.description || undefined,
          isPublished: data.isPublished,
        });
      }

      // If a new logo file was selected, upload it
      if (selectedFile) {
        savedBrand = await brandsApi.uploadBrandLogo(savedBrand.id, selectedFile);
      }

      return savedBrand;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-brands'] });
      queryClient.invalidateQueries({ queryKey: ['brands'] });
      if (onSuccess) onSuccess();
      onClose();
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        'Failed to save manufacturer';
      setErrorMessage(typeof msg === 'string' ? msg : JSON.stringify(msg));
    },
  });

  const onSubmit = (data: BrandFormData) => {
    mutation.mutate(data);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? t('editBrand') : t('btnAddBrand')}
      description={
        isEditMode
          ? (locale === 'ar' ? 'تعديل بيانات الشركة المصنعة' : 'Modify automotive manufacturer parameters')
          : (locale === 'ar' ? 'إضافة علامة تجارية فاخرة جديدة إلى الكتالوج' : 'Register a new luxury automotive brand')
      }
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button variant="outline" size="sm" onClick={onClose} disabled={mutation.isPending}>
            {t('cancel')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSubmit(onSubmit)}
            disabled={mutation.isPending}
            className="gap-2"
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('saving')}</span>
              </>
            ) : (
              <span>{t('saveChanges')}</span>
            )}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs">
        {/* Error Notification Banner */}
        {errorMessage && (
          <div className="p-3 rounded-lg bg-racing-red/10 border border-racing-red/30 text-white flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-racing-red shrink-0 mt-0.5" />
            <p className="text-xs text-racing-red font-medium leading-relaxed">{errorMessage}</p>
          </div>
        )}

        {/* Logo Upload & Preview Zone */}
        <div>
          <label className="block text-xs font-medium text-titanium-muted mb-1.5">
            {t('uploadLogo')}
          </label>
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-lg bg-obsidian-850 border border-white/15 p-2 flex items-center justify-center relative overflow-hidden shrink-0 group">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Logo Preview"
                  crossOrigin="use-credentials"
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <ImageIcon className="w-8 h-8 text-titanium-subtle" />
              )}
            </div>

            <div className="flex-1 space-y-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png, image/jpeg, image/webp"
                onChange={handleFileChange}
                className="hidden"
                id="brand-logo-upload"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="gap-1.5 text-xs"
                >
                  <Upload className="w-3.5 h-3.5 text-titanium-muted" />
                  <span>{previewUrl ? (locale === 'ar' ? 'تغيير الشعار' : 'Change Logo') : t('uploadLogo')}</span>
                </Button>

                {previewUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRemoveLogo}
                    className="gap-1.5 text-xs text-racing-red hover:bg-racing-red/10 border-racing-red/20"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t('removeLogo')}</span>
                  </Button>
                )}
              </div>
              <p className="text-[11px] text-titanium-subtle">{t('logoUploadPrompt')}</p>
            </div>
          </div>
        </div>

        {/* Brand Name */}
        <div>
          <Input
            label={t('colBrandName')}
            placeholder="e.g. Aston Martin, Bugatti, Ferrari"
            {...register('name')}
            error={errors.name?.message}
          />
        </div>

        {/* URL Slug with Auto-generate helper */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-medium text-titanium-muted">{t('colSlug')}</label>
            <button
              type="button"
              onClick={handleAutoSlug}
              disabled={!watchedName}
              className="text-[11px] text-racing-red hover:text-racing-red-hover flex items-center gap-1 disabled:opacity-40 transition-colors"
            >
              <Wand2 className="w-3 h-3" />
              <span>{t('autoGenerateSlug')}</span>
            </button>
          </div>
          <Input
            placeholder="e.g. aston-martin"
            {...register('slug')}
            error={errors.slug?.message}
            className="font-mono text-xs"
          />
          <p className="text-[11px] text-titanium-subtle mt-1">{t('slugHelp')}</p>
        </div>

        {/* Country */}
        <div>
          <Input
            label={t('colCountry')}
            placeholder="e.g. United Kingdom, Italy, Germany"
            {...register('country')}
            error={errors.country?.message}
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-medium text-titanium-muted mb-1">
            {locale === 'ar' ? 'الوصف الترويجي' : 'Overview Description'}
          </label>
          <textarea
            {...register('description')}
            rows={3}
            placeholder={
              locale === 'ar'
                ? 'أدخل نبذة موجزة عن تراث الشركة المصنعة...'
                : 'Enter a concise summary of the manufacturer heritage...'
            }
            className="w-full px-3 py-2 text-xs bg-obsidian-800 border border-white/15 rounded-md text-white placeholder:text-titanium-subtle focus:outline-none focus:ring-1 focus:ring-racing-red resize-none"
          />
          {errors.description && (
            <p className="text-[11px] text-racing-red mt-1">{errors.description.message}</p>
          )}
        </div>

        {/* Publication Status Toggle */}
        <div className="pt-2 border-t border-white/10">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              {...register('isPublished')}
              className="w-4 h-4 rounded bg-obsidian-800 border-white/20 text-racing-red focus:ring-racing-red"
            />
            <div>
              <span className="text-xs font-semibold text-white block">
                {locale === 'ar' ? 'نشر العلامة التجارية' : 'Publish Manufacturer'}
              </span>
              <span className="text-[11px] text-titanium-muted block">
                {locale === 'ar'
                  ? 'عند التفعيل، تظهر العلامة التجارية وسياراتها في كتالوج الموقع العام'
                  : 'Visible in the public showroom catalog and brand directory'}
              </span>
            </div>
          </label>
        </div>
      </form>
    </Dialog>
  );
};
