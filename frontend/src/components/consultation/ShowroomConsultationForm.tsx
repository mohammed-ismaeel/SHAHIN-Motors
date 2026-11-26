'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Vehicle } from '@/lib/api/vehicles';
import {
  submitAppointment,
  InquiryApiError,
  AppointmentType,
} from '@/lib/api/inquiries';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Compass,
  Gauge,
  RefreshCw,
  Calendar,
  Clock,
  Car,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

export interface ShowroomConsultationFormProps {
  vehicles?: Vehicle[];
  locale: string;
}

interface FormState {
  customerName: string;
  email: string;
  phone: string;
  type: AppointmentType;
  appointmentDate: string; // YYYY-MM-DD from date input
  timeSlot: string;
  vehicleId: string;
  notes: string;
  honeypot: string;
}

interface FormErrors {
  customerName?: string;
  email?: string;
  phone?: string;
  appointmentDate?: string;
  timeSlot?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s\-()]{7,30}$/;

export function ShowroomConsultationForm({
  vehicles = [],
  locale,
}: ShowroomConsultationFormProps) {
  const t = useTranslations('consultation');
  const isRtl = locale === 'ar';

  // Compute minimum selectable date (today in Asia/Damascus format YYYY-MM-DD)
  const todayString = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Damascus',
  }).format(new Date());

  const defaultTimeSlot = t('timeSlots.slot1');

  const [formData, setFormData] = useState<FormState>({
    customerName: '',
    email: '',
    phone: '',
    type: 'SHOWROOM_CONSULTATION',
    appointmentDate: '',
    timeSlot: defaultTimeSlot,
    vehicleId: '',
    notes: '',
    honeypot: '',
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isUncertainError, setIsUncertainError] = useState(false);

  const validate = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.customerName.trim() || formData.customerName.trim().length < 2) {
      newErrors.customerName = t('validation.nameRequired');
    }

    if (!formData.email.trim() || !EMAIL_REGEX.test(formData.email.trim())) {
      newErrors.email = t('validation.emailRequired');
    }

    if (!formData.phone.trim() || !PHONE_REGEX.test(formData.phone.trim())) {
      newErrors.phone = t('validation.phoneRequired');
    }

    if (!formData.appointmentDate.trim()) {
      newErrors.appointmentDate = t('validation.dateRequired');
    }

    if (!formData.timeSlot.trim()) {
      newErrors.timeSlot = t('validation.timeRequired');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setApiError(null);
    setIsUncertainError(false);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);

    try {
      // Convert YYYY-MM-DD date string to ISO 8601 string expected by backend (Damascus midday: 09:00:00Z)
      const isoDate = new Date(`${formData.appointmentDate.trim()}T09:00:00.000Z`).toISOString();

      await submitAppointment({
        customerName: formData.customerName,
        email: formData.email,
        phone: formData.phone,
        type: formData.type,
        appointmentDate: isoDate,
        timeSlot: formData.timeSlot,
        vehicleId: formData.vehicleId ? formData.vehicleId : undefined,
        notes: formData.notes.trim() ? formData.notes.trim() : undefined,
        honeypot: formData.honeypot,
      });

      setIsSuccess(true);
      // Reset form
      setFormData({
        customerName: '',
        email: '',
        phone: '',
        type: 'SHOWROOM_CONSULTATION',
        appointmentDate: '',
        timeSlot: defaultTimeSlot,
        vehicleId: '',
        notes: '',
        honeypot: '',
      });
    } catch (err: unknown) {
      if (err instanceof InquiryApiError) {
        if (err.isTimeout || err.isNetworkError) {
          setIsUncertainError(true);
          setApiError(t('errorUncertain'));
        } else {
          setApiError(err.message || t('errorGeneric'));
        }
      } else {
        setApiError(t('errorGeneric'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const appointmentTypes: {
    id: AppointmentType;
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'SHOWROOM_CONSULTATION',
      title: t('types.SHOWROOM_CONSULTATION'),
      description: t('types.SHOWROOM_CONSULTATION_DESC'),
      icon: Compass,
    },
    {
      id: 'TEST_DRIVE',
      title: t('types.TEST_DRIVE'),
      description: t('types.TEST_DRIVE_DESC'),
      icon: Gauge,
    },
    {
      id: 'TRADE_IN_VALUATION',
      title: t('types.TRADE_IN_VALUATION'),
      description: t('types.TRADE_IN_VALUATION_DESC'),
      icon: RefreshCw,
    },
  ];

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="relative overflow-hidden border border-white/15 bg-gradient-to-b from-obsidian-900 via-obsidian-950 to-obsidian-900 p-6 sm:p-12 shadow-2xl text-white"
      data-testid="showroom-consultation-form-container"
    >
      <div className="absolute top-0 right-0 w-96 h-96 bg-racing-red/10 blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
        <Badge
          variant="default"
          className="mb-2 text-xs tracking-widest border-racing-red/40 bg-racing-red/10 text-racing-red font-mono uppercase"
        >
          {t('badge')}
        </Badge>
        <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-white">
          {t('title')}
        </h2>
        <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed max-w-2xl mx-auto">
          {t('subtitle')}
        </p>
      </div>

      {isSuccess ? (
        /* SUCCESS CONFIRMATION VIEW */
        <div
          data-testid="consultation-success-view"
          className="max-w-xl mx-auto py-10 px-6 border border-white/10 bg-obsidian-950/80 text-center space-y-6"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-racing-red/15 text-racing-red border border-racing-red/30">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <div className="space-y-3">
            <Badge
              variant="secondary"
              className="border-amber-500/40 bg-amber-500/10 text-amber-300 font-mono text-[11px] uppercase tracking-wider"
            >
              {t('statusBadge')}
            </Badge>

            <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider">
              {t('successTitle')}
            </h3>

            <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
              {t('successMessage')}
            </p>
          </div>

          <div className="pt-2 flex justify-center">
            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={() => setIsSuccess(false)}
              className="border-white/20 text-white hover:bg-white/5"
            >
              {t('newRequestAction')}
            </Button>
          </div>
        </div>
      ) : (
        /* CONSULTATION REQUEST FORM */
        <form onSubmit={handleSubmit} noValidate className="max-w-4xl mx-auto space-y-8">
          {/* Appointment Type Selector */}
          <div className="space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-titanium-muted">
              {t('typeLabel')} <span className="text-racing-red">*</span>
            </label>
            <div
              className="grid grid-cols-1 md:grid-cols-3 gap-3"
              role="radiogroup"
              aria-label={t('typeLabel')}
            >
              {appointmentTypes.map((apt) => {
                const isSelected = formData.type === apt.id;
                const Icon = apt.icon;
                return (
                  <button
                    key={apt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={isSubmitting}
                    onClick={() => setFormData({ ...formData, type: apt.id })}
                    className={`p-4 border text-start transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'border-racing-red bg-racing-red/10 shadow-glow-red/20'
                        : 'border-white/10 bg-obsidian-950/60 hover:border-white/25 text-titanium-muted hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-sm font-bold ${isSelected ? 'text-white' : 'text-chrome'}`}>
                        {apt.title}
                      </span>
                      <Icon className={`h-4 w-4 shrink-0 ${isSelected ? 'text-racing-red' : 'text-titanium-muted'}`} />
                    </div>
                    <p className="text-[11px] text-titanium-muted leading-snug">
                      {apt.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Error Banner */}
          {apiError && (
            <div
              role="alert"
              className={`p-4 border text-xs leading-relaxed flex items-start gap-3 ${
                isUncertainError
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                  : 'border-racing-red/40 bg-racing-red/10 text-racing-red'
              }`}
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>{apiError}</div>
            </div>
          )}

          {/* Form Inputs Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Full Name */}
            <div>
              <label
                htmlFor="consultation-name"
                className="block text-xs font-semibold uppercase tracking-wider text-titanium-muted mb-1.5"
              >
                {t('fullName')} <span className="text-racing-red">*</span>
              </label>
              <input
                id="consultation-name"
                type="text"
                value={formData.customerName}
                onChange={(e) =>
                  setFormData({ ...formData, customerName: e.target.value })
                }
                placeholder={t('fullNamePlaceholder')}
                disabled={isSubmitting}
                aria-required="true"
                aria-invalid={Boolean(errors.customerName)}
                aria-describedby={errors.customerName ? 'c-name-error' : undefined}
                className={`w-full px-3.5 py-2.5 text-xs bg-obsidian-950 border text-white placeholder-titanium-muted/50 focus:outline-none transition-colors ${
                  errors.customerName
                    ? 'border-racing-red focus:border-racing-red'
                    : 'border-white/15 focus:border-racing-red'
                }`}
              />
              {errors.customerName && (
                <span id="c-name-error" className="block text-[11px] text-racing-red mt-1">
                  {errors.customerName}
                </span>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="consultation-email"
                className="block text-xs font-semibold uppercase tracking-wider text-titanium-muted mb-1.5"
              >
                {t('email')} <span className="text-racing-red">*</span>
              </label>
              <input
                id="consultation-email"
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder={t('emailPlaceholder')}
                disabled={isSubmitting}
                aria-required="true"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'c-email-error' : undefined}
                className={`w-full px-3.5 py-2.5 text-xs bg-obsidian-950 border text-white placeholder-titanium-muted/50 focus:outline-none transition-colors ${
                  errors.email
                    ? 'border-racing-red focus:border-racing-red'
                    : 'border-white/15 focus:border-racing-red'
                }`}
              />
              {errors.email && (
                <span id="c-email-error" className="block text-[11px] text-racing-red mt-1">
                  {errors.email}
                </span>
              )}
            </div>

            {/* Phone */}
            <div>
              <label
                htmlFor="consultation-phone"
                className="block text-xs font-semibold uppercase tracking-wider text-titanium-muted mb-1.5"
              >
                {t('phone')} <span className="text-racing-red">*</span>
              </label>
              <input
                id="consultation-phone"
                type="tel"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                placeholder={t('phonePlaceholder')}
                disabled={isSubmitting}
                aria-required="true"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'c-phone-error' : undefined}
                className={`w-full px-3.5 py-2.5 text-xs bg-obsidian-950 border text-white placeholder-titanium-muted/50 focus:outline-none transition-colors ${
                  errors.phone
                    ? 'border-racing-red focus:border-racing-red'
                    : 'border-white/15 focus:border-racing-red'
                }`}
              />
              {errors.phone && (
                <span id="c-phone-error" className="block text-[11px] text-racing-red mt-1">
                  {errors.phone}
                </span>
              )}
            </div>

            {/* Optional Vehicle Selection */}
            <div>
              <label
                htmlFor="consultation-vehicle"
                className="block text-xs font-semibold uppercase tracking-wider text-titanium-muted mb-1.5 flex items-center gap-1.5"
              >
                <Car className="h-3.5 w-3.5 text-racing-red" />
                <span>{t('vehicleLabel')}</span>
              </label>
              <select
                id="consultation-vehicle"
                value={formData.vehicleId}
                onChange={(e) =>
                  setFormData({ ...formData, vehicleId: e.target.value })
                }
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 text-xs bg-obsidian-950 border border-white/15 text-white focus:outline-none focus:border-racing-red transition-colors"
              >
                <option value="">{t('noVehicleOption')}</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.year} {v.brand?.name} {v.model} {v.trim ? `(${v.trim})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Preferred Date */}
            <div>
              <label
                htmlFor="consultation-date"
                className="block text-xs font-semibold uppercase tracking-wider text-titanium-muted mb-1.5 flex items-center gap-1.5"
              >
                <Calendar className="h-3.5 w-3.5 text-racing-red" />
                <span>{t('preferredDate')}</span> <span className="text-racing-red">*</span>
              </label>
              <input
                id="consultation-date"
                type="date"
                min={todayString}
                value={formData.appointmentDate}
                onChange={(e) =>
                  setFormData({ ...formData, appointmentDate: e.target.value })
                }
                disabled={isSubmitting}
                aria-required="true"
                aria-invalid={Boolean(errors.appointmentDate)}
                aria-describedby={errors.appointmentDate ? 'c-date-error' : undefined}
                className={`w-full px-3.5 py-2.5 text-xs bg-obsidian-950 border text-white focus:outline-none transition-colors ${
                  errors.appointmentDate
                    ? 'border-racing-red focus:border-racing-red'
                    : 'border-white/15 focus:border-racing-red'
                }`}
              />
              {errors.appointmentDate && (
                <span id="c-date-error" className="block text-[11px] text-racing-red mt-1">
                  {errors.appointmentDate}
                </span>
              )}
            </div>

            {/* Preferred Time Window */}
            <div>
              <label
                htmlFor="consultation-time"
                className="block text-xs font-semibold uppercase tracking-wider text-titanium-muted mb-1.5 flex items-center gap-1.5"
              >
                <Clock className="h-3.5 w-3.5 text-racing-red" />
                <span>{t('preferredTime')}</span> <span className="text-racing-red">*</span>
              </label>
              <select
                id="consultation-time"
                value={formData.timeSlot}
                onChange={(e) =>
                  setFormData({ ...formData, timeSlot: e.target.value })
                }
                disabled={isSubmitting}
                aria-required="true"
                aria-invalid={Boolean(errors.timeSlot)}
                aria-describedby={errors.timeSlot ? 'c-time-error' : undefined}
                className="w-full px-3.5 py-2.5 text-xs bg-obsidian-950 border border-white/15 text-white focus:outline-none focus:border-racing-red transition-colors"
              >
                <option value={t('timeSlots.slot1')}>{t('timeSlots.slot1')}</option>
                <option value={t('timeSlots.slot2')}>{t('timeSlots.slot2')}</option>
                <option value={t('timeSlots.slot3')}>{t('timeSlots.slot3')}</option>
                <option value={t('timeSlots.slot4')}>{t('timeSlots.slot4')}</option>
              </select>
              {errors.timeSlot && (
                <span id="c-time-error" className="block text-[11px] text-racing-red mt-1">
                  {errors.timeSlot}
                </span>
              )}
            </div>
          </div>

          {/* Optional Notes */}
          <div>
            <label
              htmlFor="consultation-notes"
              className="block text-xs font-semibold uppercase tracking-wider text-titanium-muted mb-1.5"
            >
              {t('notesLabel')}
            </label>
            <textarea
              id="consultation-notes"
              rows={3}
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
              placeholder={t('notesPlaceholder')}
              disabled={isSubmitting}
              className="w-full px-3.5 py-2.5 text-xs bg-obsidian-950 border border-white/15 text-white placeholder-titanium-muted/50 focus:outline-none focus:border-racing-red transition-colors resize-none"
            />
          </div>

          {/* Client-Only Honeypot Field */}
          <div style={{ display: 'none' }} aria-hidden="true">
            <label htmlFor="consultation-honeypot">{t('honeypotLabel')}</label>
            <input
              id="consultation-honeypot"
              type="text"
              name="website_url"
              tabIndex={-1}
              autoComplete="off"
              value={formData.honeypot}
              onChange={(e) =>
                setFormData({ ...formData, honeypot: e.target.value })
              }
            />
          </div>

          {/* Submit Action & Transparent Disclaimer */}
          <div className="pt-4 border-t border-white/10 flex flex-col items-center gap-4 text-center">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-10 shadow-glow-red flex items-center justify-center gap-2 font-bold"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t('submitting')}</span>
                </>
              ) : (
                <span>{t('submitAction')}</span>
              )}
            </Button>

            <div className="flex items-center gap-2 text-[11px] text-titanium-muted max-w-xl">
              <ShieldCheck className="h-4 w-4 text-racing-red shrink-0" />
              <span>{t('disclaimer')}</span>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
