'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Vehicle } from '@/lib/api/vehicles';
import { getOptimizedImageUrl } from '@/lib/media';
import {
  submitInquiry,
  InquiryApiError,
  PreferredContactMethod,
} from '@/lib/api/inquiries';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  X,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Mail,
  Phone,
  MessageSquare,
  Loader2,
  Car,
} from 'lucide-react';

export interface VehicleInquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle;
  locale: string;
  triggerRef?: React.RefObject<HTMLElement>;
}

interface FormState {
  customerName: string;
  email: string;
  phone: string;
  preferredContactMethod: PreferredContactMethod;
  message: string;
  honeypot: string;
}

interface FormErrors {
  customerName?: string;
  email?: string;
  phone?: string;
  message?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s\-()]{7,30}$/;

export function VehicleInquiryModal({
  isOpen,
  onClose,
  vehicle,
  locale,
  triggerRef,
}: VehicleInquiryModalProps) {
  const t = useTranslations('inquiryModal');
  const spotlight = useTranslations('spotlight');
  const isRtl = locale === 'ar';

  const [formData, setFormData] = useState<FormState>({
    customerName: '',
    email: '',
    phone: '',
    preferredContactMethod: 'EMAIL',
    message: '',
    honeypot: '',
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isUncertainError, setIsUncertainError] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const previouslyFocusedElementRef = useRef<HTMLElement | null>(null);

  // Reset internal states on open
  useEffect(() => {
    if (isOpen) {
      previouslyFocusedElementRef.current = document.activeElement as HTMLElement;
      setIsSuccess(false);
      setApiError(null);
      setIsUncertainError(false);
      setErrors({});
      // Keep previous field values in case user re-opened, or reset if completed
      const timer = setTimeout(() => {
        nameInputRef.current?.focus();
      }, 50);
      document.body.style.overflow = 'hidden';
      return () => {
        clearTimeout(timer);
        document.body.style.overflow = '';
      };
    } else {
      document.body.style.overflow = '';
    }
  }, [isOpen]);

  // Safe dismiss handler that restores focus to the triggering element
  const handleSafeClose = useCallback(() => {
    if (isSubmitting) return; // Prevent accidental close while network in flight
    onClose();
    setTimeout(() => {
      if (triggerRef?.current) {
        triggerRef.current.focus();
      } else if (previouslyFocusedElementRef.current) {
        previouslyFocusedElementRef.current.focus();
      }
    }, 50);
  }, [isSubmitting, onClose, triggerRef]);

  // Focus trap and Escape key listener
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (!isSubmitting) {
          event.preventDefault();
          handleSafeClose();
        }
        return;
      }

      if (event.key === 'Tab' && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input:not([aria-hidden="true"]), select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (event.shiftKey) {
          if (document.activeElement === firstElement) {
            event.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            event.preventDefault();
            firstElement.focus();
          }
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, handleSafeClose]);

  if (!isOpen) return null;

  // Format public price
  let formattedPrice: string;
  if (vehicle.isPriceOnRequest || !vehicle.price) {
    formattedPrice = spotlight('priceOnRequest');
  } else {
    const numPrice = Number(vehicle.price);
    if (isNaN(numPrice)) {
      formattedPrice = spotlight('priceOnRequest');
    } else {
      try {
        formattedPrice = new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: vehicle.currency || 'USD',
          maximumFractionDigits: 0,
        }).format(numPrice);
      } catch {
        formattedPrice = `${vehicle.currency || 'USD'} ${numPrice.toLocaleString(locale)}`;
      }
    }
  }

  const primaryImage =
    vehicle.primaryImage?.url || vehicle.images?.[0]?.url || null;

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

    if (!formData.message.trim() || formData.message.trim().length < 10) {
      newErrors.message = t('validation.messageRequired');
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
      await submitInquiry({
        customerName: formData.customerName,
        email: formData.email,
        phone: formData.phone,
        preferredContactMethod: formData.preferredContactMethod,
        message: formData.message,
        vehicleId: vehicle.id,
        honeypot: formData.honeypot,
      });

      setIsSuccess(true);
      // Reset form on success
      setFormData({
        customerName: '',
        email: '',
        phone: '',
        preferredContactMethod: 'EMAIL',
        message: '',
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="presentation"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
        onClick={handleSafeClose}
        aria-hidden="true"
      />

      {/* Dialog Surface */}
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="inquiry-dialog-title"
        aria-describedby="inquiry-dialog-description"
        dir={isRtl ? 'rtl' : 'ltr'}
        data-testid="vehicle-inquiry-modal"
        className="relative w-full max-w-xl border border-white/20 bg-obsidian-950 p-6 sm:p-8 shadow-2xl z-10 my-auto text-white rounded-none"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={handleSafeClose}
          disabled={isSubmitting}
          aria-label={t('closeDialog')}
          className="absolute top-4 right-4 rtl:right-auto rtl:left-4 p-2 text-titanium-muted hover:text-white transition-colors focus:outline-none focus:ring-1 focus:ring-racing-red disabled:opacity-50"
        >
          <X className="h-5 w-5" />
        </button>

        {isSuccess ? (
          /* SUCCESS VIEW */
          <div className="py-8 text-center space-y-6" data-testid="inquiry-success-view">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-racing-red/15 text-racing-red border border-racing-red/30">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div className="space-y-2">
              <h3
                id="inquiry-dialog-title"
                className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider"
              >
                {t('successTitle')}
              </h3>
              <p
                id="inquiry-dialog-description"
                className="text-xs sm:text-sm text-titanium-muted max-w-md mx-auto leading-relaxed"
              >
                {t('successMessage')}
              </p>
            </div>
            <div className="pt-4">
              <Button
                variant="primary"
                size="lg"
                onClick={handleSafeClose}
                className="w-full sm:w-auto px-8 shadow-glow-red"
              >
                {t('successClose')}
              </Button>
            </div>
          </div>
        ) : (
          /* INQUIRY FORM VIEW */
          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            {/* Header */}
            <div className="space-y-1 pr-8 rtl:pr-0 rtl:pl-8">
              <div className="flex items-center gap-2 text-racing-red text-xs font-mono uppercase tracking-widest">
                <Shield className="h-3.5 w-3.5" />
                <span>{t('confidentialNotice')}</span>
              </div>
              <h2
                id="inquiry-dialog-title"
                className="text-xl sm:text-2xl font-black text-white tracking-wide uppercase"
              >
                {t('dialogTitle')}
              </h2>
              <p
                id="inquiry-dialog-description"
                className="text-xs text-titanium-muted leading-relaxed"
              >
                {t('dialogDescription')}
              </p>
            </div>

            {/* Public Vehicle Context Card (No VIN, No DB UUID) */}
            <div
              data-testid="inquiry-vehicle-context"
              className="flex items-center gap-4 p-3.5 border border-white/10 bg-obsidian-900 rounded-none"
            >
              <div className="relative h-16 w-24 shrink-0 overflow-hidden bg-black/60 border border-white/10 flex items-center justify-center">
                {primaryImage ? (
                  <Image
                    src={getOptimizedImageUrl(primaryImage, 'thumb')}
                    alt={`${vehicle.brand.name} ${vehicle.model}`}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                ) : (
                  <Car className="h-6 w-6 text-titanium-muted" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[10px] uppercase tracking-widest text-titanium-muted block">
                  {t('vehicleContextLabel')}
                </span>
                <div className="text-sm font-bold text-white truncate">
                  {vehicle.year} {vehicle.brand.name} {vehicle.model}
                </div>
                {vehicle.trim && (
                  <div className="text-xs text-titanium-muted truncate">
                    {vehicle.trim}
                  </div>
                )}
                <div className="text-xs font-mono text-chrome font-bold mt-0.5">
                  {formattedPrice}
                </div>
              </div>
            </div>

            {/* Error Banner */}
            {apiError && (
              <div
                role="alert"
                className={`p-3.5 border text-xs leading-relaxed flex items-start gap-2.5 ${
                  isUncertainError
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                    : 'border-racing-red/40 bg-racing-red/10 text-racing-red'
                }`}
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>{apiError}</div>
              </div>
            )}

            {/* Form Fields */}
            <div className="space-y-4">
              {/* Full Name */}
              <div>
                <label
                  htmlFor="inquiry-customer-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-titanium-muted mb-1.5"
                >
                  {t('fullName')} <span className="text-racing-red">*</span>
                </label>
                <input
                  ref={nameInputRef}
                  id="inquiry-customer-name"
                  type="text"
                  value={formData.customerName}
                  onChange={(e) =>
                    setFormData({ ...formData, customerName: e.target.value })
                  }
                  placeholder={t('fullNamePlaceholder')}
                  disabled={isSubmitting}
                  aria-required="true"
                  aria-invalid={Boolean(errors.customerName)}
                  aria-describedby={errors.customerName ? 'name-error' : undefined}
                  className={`w-full px-3.5 py-2.5 text-xs bg-obsidian-900 border text-white placeholder-titanium-muted/50 focus:outline-none transition-colors ${
                    errors.customerName
                      ? 'border-racing-red focus:border-racing-red'
                      : 'border-white/15 focus:border-racing-red'
                  }`}
                />
                {errors.customerName && (
                  <span id="name-error" className="block text-[11px] text-racing-red mt-1">
                    {errors.customerName}
                  </span>
                )}
              </div>

              {/* Email & Phone Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="inquiry-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-titanium-muted mb-1.5"
                  >
                    {t('email')} <span className="text-racing-red">*</span>
                  </label>
                  <input
                    id="inquiry-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder={t('emailPlaceholder')}
                    disabled={isSubmitting}
                    aria-required="true"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'email-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-xs bg-obsidian-900 border text-white placeholder-titanium-muted/50 focus:outline-none transition-colors ${
                      errors.email
                        ? 'border-racing-red focus:border-racing-red'
                        : 'border-white/15 focus:border-racing-red'
                    }`}
                  />
                  {errors.email && (
                    <span id="email-error" className="block text-[11px] text-racing-red mt-1">
                      {errors.email}
                    </span>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="inquiry-phone"
                    className="block text-xs font-semibold uppercase tracking-wider text-titanium-muted mb-1.5"
                  >
                    {t('phone')} <span className="text-racing-red">*</span>
                  </label>
                  <input
                    id="inquiry-phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    placeholder={t('phonePlaceholder')}
                    disabled={isSubmitting}
                    aria-required="true"
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'phone-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-xs bg-obsidian-900 border text-white placeholder-titanium-muted/50 focus:outline-none transition-colors ${
                      errors.phone
                        ? 'border-racing-red focus:border-racing-red'
                        : 'border-white/15 focus:border-racing-red'
                    }`}
                  />
                  {errors.phone && (
                    <span id="phone-error" className="block text-[11px] text-racing-red mt-1">
                      {errors.phone}
                    </span>
                  )}
                </div>
              </div>

              {/* Preferred Contact Method */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-titanium-muted mb-1.5">
                  {t('preferredContact')}
                </span>
                <div
                  className="grid grid-cols-3 gap-2"
                  role="radiogroup"
                  aria-label={t('preferredContact')}
                >
                  {(
                    [
                      { id: 'EMAIL', label: t('contactEmail'), icon: Mail },
                      { id: 'PHONE', label: t('contactPhone'), icon: Phone },
                      { id: 'WHATSAPP', label: t('contactWhatsapp'), icon: MessageSquare },
                    ] as const
                  ).map((option) => {
                    const isSelected = formData.preferredContactMethod === option.id;
                    const Icon = option.icon;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={isSubmitting}
                        onClick={() =>
                          setFormData({ ...formData, preferredContactMethod: option.id })
                        }
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium border transition-all ${
                          isSelected
                            ? 'border-racing-red bg-racing-red/10 text-white shadow-sm'
                            : 'border-white/15 bg-obsidian-900 text-titanium-muted hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Inquiry Message */}
              <div>
                <label
                  htmlFor="inquiry-message"
                  className="block text-xs font-semibold uppercase tracking-wider text-titanium-muted mb-1.5"
                >
                  {t('message')} <span className="text-racing-red">*</span>
                </label>
                <textarea
                  id="inquiry-message"
                  rows={3}
                  value={formData.message}
                  onChange={(e) =>
                    setFormData({ ...formData, message: e.target.value })
                  }
                  placeholder={t('messagePlaceholder')}
                  disabled={isSubmitting}
                  aria-required="true"
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'message-error' : undefined}
                  className={`w-full px-3.5 py-2.5 text-xs bg-obsidian-900 border text-white placeholder-titanium-muted/50 focus:outline-none transition-colors resize-none ${
                    errors.message
                      ? 'border-racing-red focus:border-racing-red'
                      : 'border-white/15 focus:border-racing-red'
                  }`}
                />
                {errors.message && (
                  <span id="message-error" className="block text-[11px] text-racing-red mt-1">
                    {errors.message}
                  </span>
                )}
              </div>

              {/* Client-Only Honeypot Field (Offscreen, inaccessible to humans) */}
              <div style={{ display: 'none' }} aria-hidden="true">
                <label htmlFor="website-url-honeypot">{t('honeypotLabel')}</label>
                <input
                  id="website-url-honeypot"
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
            </div>

            {/* Actions */}
            <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-white/10">
              <Button
                type="button"
                variant="outline"
                size="default"
                onClick={handleSafeClose}
                disabled={isSubmitting}
                className="w-full sm:w-auto border-white/20 text-titanium-muted hover:text-white"
              >
                {t('cancelAction')}
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="default"
                disabled={isSubmitting}
                className="w-full sm:w-auto shadow-glow-red flex items-center justify-center gap-2 font-bold"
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
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
