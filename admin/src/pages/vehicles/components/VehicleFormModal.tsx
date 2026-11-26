import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useI18n } from '../../../i18n/I18nContext';
import { Dialog } from '../../../components/ui/Dialog';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Vehicle, Brand, CreateVehicleInput, UpdateVehicleInput, BodyType, FuelType, Transmission, VehicleStatus } from '../../../types';
import { vehicleApi } from '../../../api/vehicles';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import axios from 'axios';

const vehicleFormSchema = z.object({
  brandId: z.string().min(1, 'Manufacturer is required'),
  model: z.string().min(1, 'Model name is required').max(100),
  trim: z.string().max(100).optional().or(z.literal('')),
  year: z.coerce
    .number({ invalid_type_error: 'Year must be a number' })
    .int()
    .min(1900, 'Year must be 1900 or later')
    .max(new Date().getFullYear() + 2, 'Year cannot be more than 2 years in future'),
  price: z.coerce.number().min(0, 'Price must be non-negative').optional().nullable(),
  isPriceOnRequest: z.boolean().default(false),
  currency: z.string().max(10).default('USD'),
  mileage: z.coerce.number().int().min(0, 'Mileage cannot be negative').default(0),
  mileageUnit: z.string().max(10).default('km'),
  bodyType: z.enum(['SEDAN', 'COUPE', 'SUV', 'CABRIOLET', 'SUPERCAR']),
  fuelType: z.enum(['PETROL', 'DIESEL', 'HYBRID', 'ELECTRIC']),
  transmission: z.enum(['AUTOMATIC', 'MANUAL', 'DUAL_CLUTCH']),
  drivetrain: z.string().max(50).optional().or(z.literal('')),
  engineSize: z.string().max(50).optional().or(z.literal('')),
  powerHp: z.coerce.number().int().min(0).optional().nullable(),
  exteriorColor: z.string().min(1, 'Exterior color is required').max(50),
  interiorColor: z.string().min(1, 'Interior color is required').max(50),
  vin: z.string().max(50).optional().or(z.literal('')),
  status: z.enum(['AVAILABLE', 'RESERVED', 'SOLD']).default('AVAILABLE'),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(false),
  descriptionEn: z.string().optional().or(z.literal('')),
  descriptionAr: z.string().optional().or(z.literal('')),
});

type FormValues = z.infer<typeof vehicleFormSchema>;

interface VehicleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
  initialData?: Vehicle | null;
  brands: Brand[];
}

export const VehicleFormModal: React.FC<VehicleFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialData,
  brands,
}) => {
  const { t, locale } = useI18n();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditMode = Boolean(initialData);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: {
      brandId: '',
      model: '',
      trim: '',
      year: new Date().getFullYear(),
      price: undefined,
      isPriceOnRequest: false,
      currency: 'USD',
      mileage: 0,
      mileageUnit: 'km',
      bodyType: 'COUPE',
      fuelType: 'PETROL',
      transmission: 'DUAL_CLUTCH',
      drivetrain: '',
      engineSize: '',
      powerHp: undefined,
      exteriorColor: '',
      interiorColor: '',
      vin: '',
      status: 'AVAILABLE',
      isFeatured: false,
      isPublished: false,
      descriptionEn: '',
      descriptionAr: '',
    },
  });

  const isPriceOnRequestWatch = watch('isPriceOnRequest');

  // Reset or pre-fill form when modal opens or initialData changes
  useEffect(() => {
    if (isOpen) {
      setServerError(null);
      if (initialData) {
        reset({
          brandId: initialData.brandId || initialData.brand?.id || '',
          model: initialData.model || '',
          trim: initialData.trim || '',
          year: initialData.year || new Date().getFullYear(),
          price: initialData.price ? parseFloat(initialData.price) : undefined,
          isPriceOnRequest: Boolean(initialData.isPriceOnRequest),
          currency: initialData.currency || 'USD',
          mileage: initialData.mileage ?? 0,
          mileageUnit: initialData.mileageUnit || 'km',
          bodyType: (initialData.bodyType as BodyType) || 'COUPE',
          fuelType: (initialData.fuelType as FuelType) || 'PETROL',
          transmission: (initialData.transmission as Transmission) || 'DUAL_CLUTCH',
          drivetrain: initialData.drivetrain || '',
          engineSize: initialData.engineSize || '',
          powerHp: initialData.powerHp ?? undefined,
          exteriorColor: initialData.exteriorColor || '',
          interiorColor: initialData.interiorColor || '',
          vin: initialData.vin || '',
          status: (initialData.status as VehicleStatus) || 'AVAILABLE',
          isFeatured: Boolean(initialData.isFeatured),
          isPublished: Boolean(initialData.isPublished),
          descriptionEn: initialData.descriptionEn || '',
          descriptionAr: initialData.descriptionAr || '',
        });
      } else {
        reset({
          brandId: brands[0]?.id || '',
          model: '',
          trim: '',
          year: new Date().getFullYear(),
          price: undefined,
          isPriceOnRequest: false,
          currency: 'USD',
          mileage: 0,
          mileageUnit: 'km',
          bodyType: 'COUPE',
          fuelType: 'PETROL',
          transmission: 'DUAL_CLUTCH',
          drivetrain: '',
          engineSize: '',
          powerHp: undefined,
          exteriorColor: '',
          interiorColor: '',
          vin: '',
          status: 'AVAILABLE',
          isFeatured: false,
          isPublished: false,
          descriptionEn: '',
          descriptionAr: '',
        });
      }
    }
  }, [isOpen, initialData, reset, brands]);

  const onSubmit = async (values: FormValues) => {
    try {
      setIsSubmitting(true);
      setServerError(null);

      // Clean payload
      const payload: CreateVehicleInput = {
        brandId: values.brandId,
        model: values.model.trim(),
        trim: values.trim?.trim() || undefined,
        year: values.year,
        price: values.isPriceOnRequest || values.price === null || values.price === undefined || isNaN(values.price)
          ? undefined
          : values.price,
        isPriceOnRequest: values.isPriceOnRequest,
        currency: values.currency || 'USD',
        mileage: values.mileage ?? 0,
        mileageUnit: values.mileageUnit || 'km',
        bodyType: values.bodyType,
        fuelType: values.fuelType,
        transmission: values.transmission,
        drivetrain: values.drivetrain?.trim() || undefined,
        engineSize: values.engineSize?.trim() || undefined,
        powerHp: values.powerHp || undefined,
        exteriorColor: values.exteriorColor.trim(),
        interiorColor: values.interiorColor.trim(),
        vin: values.vin?.trim() || undefined,
        status: values.status,
        isFeatured: values.isFeatured,
        isPublished: values.isPublished,
        descriptionEn: values.descriptionEn?.trim() || undefined,
        descriptionAr: values.descriptionAr?.trim() || undefined,
      };

      if (isEditMode && initialData) {
        await vehicleApi.updateVehicle(initialData.id, payload as UpdateVehicleInput);
        onSuccess(t('vehicleUpdatedSuccess'));
      } else {
        await vehicleApi.createVehicle(payload);
        onSuccess(t('vehicleCreatedSuccess'));
      }
      onClose();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const errorData = err.response?.data;
        const msg =
          errorData?.message ||
          (Array.isArray(errorData?.errors) ? errorData.errors.join(', ') : null) ||
          t('errorGeneric');
        setServerError(msg);
      } else {
        setServerError(t('errorGeneric'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? t('dialogEditVehicle') : t('dialogAddVehicle')}
      description={
        isEditMode
          ? `${initialData?.brand?.name || ''} ${initialData?.model || ''}`
          : locale === 'ar'
            ? 'أدخل بيانات ومواصفات المركبة الجديدة في مخزون صالة العرض'
            : 'Enter new luxury vehicle specifications into showroom inventory'
      }
      maxWidth="2xl"
      footer={
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
          >
            {t('cancel')}
          </Button>
          <Button
            type="submit"
            form="vehicle-form"
            variant="primary"
            size="sm"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? isEditMode
                ? t('btnUpdating')
                : t('btnCreating')
              : isEditMode
                ? t('btnSaveVehicle')
                : t('btnCreateVehicle')}
          </Button>
        </div>
      }
    >
      <form id="vehicle-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {serverError && (
          <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-md text-red-200 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">{t('deleteConflictTitle')}</span>
              <span>{serverError}</span>
            </div>
          </div>
        )}

        {/* SECTION 1: Basic Information */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-titanium-muted border-b border-white/10 pb-1.5 flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-racing-red" />
            {t('sectionBasicInfo')}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Brand */}
            <div>
              <Select
                id="brandId"
                label={t('fieldBrand')}
                error={errors.brandId?.message}
                options={[
                  { value: '', label: t('selectBrandPlaceholder') },
                  ...brands.map((b) => ({
                    value: b.id,
                    label: `${b.name}${!b.isPublished ? ' (Unpublished)' : ''}`,
                  })),
                ]}
                {...register('brandId')}
              />
            </div>

            {/* Model */}
            <div>
              <Input
                id="model"
                label={t('fieldModel')}
                placeholder="e.g. 911 GT3 RS, SF90 Stradale"
                error={errors.model?.message}
                {...register('model')}
              />
            </div>

            {/* Trim */}
            <div>
              <Input
                id="trim"
                label={t('fieldTrim')}
                placeholder={t('trimPlaceholder')}
                error={errors.trim?.message}
                {...register('trim')}
              />
            </div>

            {/* Year */}
            <div>
              <Input
                id="year"
                type="number"
                label={t('fieldYear')}
                placeholder="2024"
                error={errors.year?.message}
                {...register('year')}
              />
            </div>

            {/* VIN */}
            <div className="sm:col-span-2">
              <Input
                id="vin"
                label={t('fieldVin')}
                placeholder={t('vinPlaceholder')}
                error={errors.vin?.message}
                helperText={locale === 'ar' ? 'رقم الهيكل يظل سرياً ومتاحاً للإدارة فقط ولا يظهر للجمهور' : 'VIN remains confidential to admin and is never exposed in public endpoints'}
                {...register('vin')}
              />
            </div>
          </div>
        </div>

        {/* SECTION 2: Pricing & Valuation */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-titanium-muted border-b border-white/10 pb-1.5 flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-racing-red" />
            {t('sectionPricing')}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Price */}
            <div>
              <Input
                id="price"
                type="number"
                step="any"
                label={t('fieldPrice')}
                placeholder="295000"
                disabled={isPriceOnRequestWatch}
                error={errors.price?.message}
                {...register('price')}
              />
            </div>

            {/* Currency */}
            <div>
              <Input
                id="currency"
                label={t('fieldCurrency')}
                defaultValue="USD"
                error={errors.currency?.message}
                {...register('currency')}
              />
            </div>

            {/* Price on Request Checkbox */}
            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-white/20 bg-obsidian-800 text-racing-red focus:ring-racing-red focus:ring-offset-0 cursor-pointer"
                  checked={isPriceOnRequestWatch}
                  onChange={(e) => {
                    setValue('isPriceOnRequest', e.target.checked);
                    if (e.target.checked) {
                      setValue('price', undefined);
                    }
                  }}
                />
                <span className="text-xs text-white font-medium">
                  {t('fieldPriceOnRequest')}
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* SECTION 3: Technical Specifications */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-titanium-muted border-b border-white/10 pb-1.5 flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-racing-red" />
            {t('sectionSpecs')}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Body Type */}
            <div>
              <Select
                id="bodyType"
                label={t('fieldBodyType')}
                error={errors.bodyType?.message}
                options={[
                  { value: 'COUPE', label: t('bodyCoupe') },
                  { value: 'SUPERCAR', label: t('bodySupercar') },
                  { value: 'SEDAN', label: t('bodySedan') },
                  { value: 'SUV', label: t('bodySuv') },
                  { value: 'CABRIOLET', label: t('bodyCabriolet') },
                ]}
                {...register('bodyType')}
              />
            </div>

            {/* Fuel Type */}
            <div>
              <Select
                id="fuelType"
                label={t('fieldFuelType')}
                error={errors.fuelType?.message}
                options={[
                  { value: 'PETROL', label: t('fuelPetrol') },
                  { value: 'HYBRID', label: t('fuelHybrid') },
                  { value: 'ELECTRIC', label: t('fuelElectric') },
                  { value: 'DIESEL', label: t('fuelDiesel') },
                ]}
                {...register('fuelType')}
              />
            </div>

            {/* Transmission */}
            <div>
              <Select
                id="transmission"
                label={t('fieldTransmission')}
                error={errors.transmission?.message}
                options={[
                  { value: 'DUAL_CLUTCH', label: t('transDualClutch') },
                  { value: 'AUTOMATIC', label: t('transAutomatic') },
                  { value: 'MANUAL', label: t('transManual') },
                ]}
                {...register('transmission')}
              />
            </div>

            {/* Mileage */}
            <div>
              <Input
                id="mileage"
                type="number"
                label={t('fieldMileage')}
                placeholder="1200"
                error={errors.mileage?.message}
                {...register('mileage')}
              />
            </div>

            {/* Mileage Unit */}
            <div>
              <Select
                id="mileageUnit"
                label={t('fieldMileageUnit')}
                options={[
                  { value: 'km', label: 'Kilometers (km)' },
                  { value: 'mi', label: 'Miles (mi)' },
                ]}
                {...register('mileageUnit')}
              />
            </div>

            {/* Drivetrain */}
            <div>
              <Input
                id="drivetrain"
                label={t('fieldDrivetrain')}
                placeholder="e.g. AWD, RWD"
                error={errors.drivetrain?.message}
                {...register('drivetrain')}
              />
            </div>

            {/* Exterior Color */}
            <div>
              <Input
                id="exteriorColor"
                label={t('fieldExteriorColor')}
                placeholder="e.g. GT Silver Metallic"
                error={errors.exteriorColor?.message}
                {...register('exteriorColor')}
              />
            </div>

            {/* Interior Color */}
            <div>
              <Input
                id="interiorColor"
                label={t('fieldInteriorColor')}
                placeholder="e.g. Black / Guard Red"
                error={errors.interiorColor?.message}
                {...register('interiorColor')}
              />
            </div>

            {/* Engine Size */}
            <div>
              <Input
                id="engineSize"
                label={t('fieldEngineSize')}
                placeholder="e.g. 4.0L Flat-6"
                error={errors.engineSize?.message}
                {...register('engineSize')}
              />
            </div>

            {/* Horsepower */}
            <div className="sm:col-span-3 sm:w-1/3">
              <Input
                id="powerHp"
                type="number"
                label={t('fieldPowerHp')}
                placeholder="518"
                error={errors.powerHp?.message}
                {...register('powerHp')}
              />
            </div>
          </div>
        </div>

        {/* SECTION 4: Publication & Inventory State */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-titanium-muted border-b border-white/10 pb-1.5 flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-racing-red" />
            {t('sectionPublication')}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Inventory Status */}
            <div>
              <Select
                id="status"
                label={t('fieldVehicleStatus')}
                options={[
                  { value: 'AVAILABLE', label: t('statusAvailable') },
                  { value: 'RESERVED', label: t('statusReserved') },
                  { value: 'SOLD', label: t('statusSold') },
                ]}
                {...register('status')}
              />
            </div>

            {/* Featured Checkbox */}
            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-white/20 bg-obsidian-800 text-racing-red focus:ring-racing-red focus:ring-offset-0 cursor-pointer"
                  {...register('isFeatured')}
                />
                <span className="text-xs text-white font-medium">
                  {t('fieldFeatured')}
                </span>
              </label>
            </div>

            {/* Published Checkbox */}
            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-white/20 bg-obsidian-800 text-racing-red focus:ring-racing-red focus:ring-offset-0 cursor-pointer"
                  {...register('isPublished')}
                />
                <span className="text-xs text-white font-medium">
                  {t('fieldPublished')}
                </span>
              </label>
            </div>
          </div>

          {/* Descriptions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div>
              <label className="block text-xs font-semibold text-chrome uppercase tracking-wider mb-1.5">
                {t('fieldDescriptionEn')}
              </label>
              <textarea
                rows={3}
                className="w-full px-3 py-2 text-xs bg-obsidian-800 border border-white/15 rounded-md text-white placeholder:text-titanium-subtle focus:outline-none focus:ring-1 focus:ring-racing-red"
                placeholder="Showroom description in English..."
                {...register('descriptionEn')}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-chrome uppercase tracking-wider mb-1.5">
                {t('fieldDescriptionAr')}
              </label>
              <textarea
                rows={3}
                dir="rtl"
                className="w-full px-3 py-2 text-xs bg-obsidian-800 border border-white/15 rounded-md text-white placeholder:text-titanium-subtle focus:outline-none focus:ring-1 focus:ring-racing-red"
                placeholder="وصف صالة العرض باللغة العربية..."
                {...register('descriptionAr')}
              />
            </div>
          </div>
        </div>
      </form>
    </Dialog>
  );
};
