import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { VehicleInquiryModal } from './VehicleInquiryModal';
import { Vehicle } from '@/lib/api/vehicles';
import * as inquiryApi from '@/lib/api/inquiries';
import enMessages from '../../../messages/en.json';
import arMessages from '../../../messages/ar.json';

const mockVehicle: Vehicle = {
  id: 'veh-test-uuid-999',
  brandId: 'brand-uuid-1',
  model: '718 Cayman GT4 RS',
  trim: 'Clubsport Spec',
  year: 2024,
  price: '195000',
  isPriceOnRequest: false,
  currency: 'USD',
  mileage: 800,
  mileageUnit: 'km',
  bodyType: 'SUPERCAR',
  fuelType: 'PETROL',
  transmission: 'DUAL_CLUTCH',
  drivetrain: 'RWD',
  engineSize: '4.0L Flat-6',
  powerHp: 493,
  exteriorColor: 'Arctic Grey',
  interiorColor: 'Black / Race-Tex',
  status: 'AVAILABLE',
  isFeatured: true,
  isPublished: true,
  specifications: null,
  descriptionEn: 'Porsche 718 Cayman GT4 RS Clubsport',
  descriptionAr: 'بورشه 718 كايمان GT4 RS',
  createdAt: '2026-10-23T20:00:00.000Z',
  updatedAt: '2026-10-23T20:00:00.000Z',
  brand: {
    id: 'brand-uuid-1',
    name: 'Porsche',
    slug: 'porsche',
    logoUrl: null,
    country: 'Germany',
  },
  images: [
    {
      id: 'img-1',
      vehicleId: 'veh-test-uuid-999',
      url: 'https://images.unsplash.com/photo-gt4rs.jpg',
      altText: 'Front 3/4 view',
      isPrimary: true,
      sortOrder: 0,
    },
  ],
  primaryImage: {
    id: 'img-1',
    vehicleId: 'veh-test-uuid-999',
    url: 'https://images.unsplash.com/photo-gt4rs.jpg',
    altText: 'Front 3/4 view',
    isPrimary: true,
    sortOrder: 0,
  },
};

function renderModal(props: Partial<React.ComponentProps<typeof VehicleInquiryModal>> = {}, locale = 'en') {
  const messages = locale === 'ar' ? arMessages : enMessages;
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    vehicle: mockVehicle,
    locale,
    ...props,
  };

  return {
    ...render(
      <NextIntlClientProvider locale={locale} messages={messages}>
        <VehicleInquiryModal {...defaultProps} />
      </NextIntlClientProvider>,
    ),
    props: defaultProps,
  };
}

describe('VehicleInquiryModal', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders with accessible dialog semantics and does not render when closed', () => {
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <VehicleInquiryModal isOpen={false} onClose={vi.fn()} vehicle={mockVehicle} locale="en" />
      </NextIntlClientProvider>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <VehicleInquiryModal isOpen={true} onClose={vi.fn()} vehicle={mockVehicle} locale="en" />
      </NextIntlClientProvider>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'inquiry-dialog-title');
    expect(dialog).toHaveAttribute('aria-describedby', 'inquiry-dialog-description');
  });

  it('displays public vehicle context without exposing VIN or internal database IDs', () => {
    renderModal();

    const contextCard = screen.getByTestId('inquiry-vehicle-context');
    expect(contextCard).toHaveTextContent('2024 Porsche 718 Cayman GT4 RS');
    expect(contextCard).toHaveTextContent('Clubsport Spec');
    expect(contextCard).toHaveTextContent('$195,000');

    // Strict privacy guarantee: no VIN or internal database UUID rendered
    expect(screen.queryByText('veh-test-uuid-999')).not.toBeInTheDocument();
    expect(screen.queryByText(/vin/i)).not.toBeInTheDocument();
  });

  it('renders Arabic layout with RTL direction and translated strings', () => {
    renderModal({}, 'ar');

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('dir', 'rtl');
    expect(screen.getByText('استفسار خاص وترتيبات الشراء')).toBeInTheDocument();
    expect(screen.getByText('الاسم الكامل')).toBeInTheDocument();
  });

  it('validates required fields and shows localized validation messages on empty submit', async () => {
    renderModal();

    const submitBtn = screen.getByRole('button', { name: /Submit Confidential Inquiry/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText('Full name is required (minimum 2 characters).')).toBeInTheDocument();
    expect(screen.getByText('A valid email address is required.')).toBeInTheDocument();
    expect(screen.getByText('A valid telephone number is required.')).toBeInTheDocument();
    expect(screen.getByText('Please include an inquiry message (minimum 10 characters).')).toBeInTheDocument();
  });

  it('validates invalid email format and whitespace-only name', async () => {
    renderModal();

    const nameInput = screen.getByPlaceholderText('Alexander Wright');
    const emailInput = screen.getByPlaceholderText('alexander@example.com');
    const phoneInput = screen.getByPlaceholderText('+1 (555) 000-0000');
    const messageInput = screen.getByPlaceholderText(/Please specify your questions/i);

    fireEvent.change(nameInput, { target: { value: '   ' } });
    fireEvent.change(emailInput, { target: { value: 'invalid-email-format' } });
    fireEvent.change(phoneInput, { target: { value: '+1 555-1234' } });
    fireEvent.change(messageInput, { target: { value: 'This is a valid inquiry message.' } });

    const submitBtn = screen.getByRole('button', { name: /Submit Confidential Inquiry/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText('Full name is required (minimum 2 characters).')).toBeInTheDocument();
    expect(screen.getByText('A valid email address is required.')).toBeInTheDocument();
  });

  it('submits successfully with valid data, passing vehicleId and contact method', async () => {
    const submitSpy = vi.spyOn(inquiryApi, 'submitInquiry').mockResolvedValue({
      success: true,
      data: {
        id: 'inq-real-123',
        vehicleId: 'veh-test-uuid-999',
        customerName: 'Alexander Wright',
        email: 'alexander@example.com',
        phone: '+1 555-0199',
        message: 'I am interested in acquiring this GT4 RS with worldwide transport.',
        preferredContactMethod: 'WHATSAPP',
        status: 'PENDING',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });

    renderModal();

    fireEvent.change(screen.getByPlaceholderText('Alexander Wright'), {
      target: { value: 'Alexander Wright' },
    });
    fireEvent.change(screen.getByPlaceholderText('alexander@example.com'), {
      target: { value: 'alexander@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('+1 (555) 000-0000'), {
      target: { value: '+1 555-0199' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Please specify your questions/i), {
      target: { value: 'I am interested in acquiring this GT4 RS with worldwide transport.' },
    });

    // Select WhatsApp
    const whatsappBtn = screen.getByRole('radio', { name: /WhatsApp/i });
    fireEvent.click(whatsappBtn);

    const submitBtn = screen.getByRole('button', { name: /Submit Confidential Inquiry/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith({
        customerName: 'Alexander Wright',
        email: 'alexander@example.com',
        phone: '+1 555-0199',
        preferredContactMethod: 'WHATSAPP',
        message: 'I am interested in acquiring this GT4 RS with worldwide transport.',
        vehicleId: 'veh-test-uuid-999',
        honeypot: '',
      });
    });

    expect(await screen.findByTestId('inquiry-success-view')).toBeInTheDocument();
    expect(screen.getByText('Inquiry Successfully Transmitted')).toBeInTheDocument();
  });

  it('prevents duplicate submissions while a request is pending', async () => {
    let resolvePromise: (value: any) => void;
    const pendingPromise = new Promise((resolve) => {
      resolvePromise = resolve;
    });

    const submitSpy = vi.spyOn(inquiryApi, 'submitInquiry').mockReturnValue(pendingPromise as any);

    renderModal();

    fireEvent.change(screen.getByPlaceholderText('Alexander Wright'), {
      target: { value: 'Alexander Wright' },
    });
    fireEvent.change(screen.getByPlaceholderText('alexander@example.com'), {
      target: { value: 'alexander@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('+1 (555) 000-0000'), {
      target: { value: '+1 555-0199' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Please specify your questions/i), {
      target: { value: 'I am interested in acquiring this vehicle.' },
    });

    const submitBtn = screen.getByRole('button', { name: /Submit Confidential Inquiry/i });
    fireEvent.click(submitBtn);

    // During in-flight request, submit button is disabled
    expect(screen.getByRole('button', { name: /Transmitting Inquiry/i })).toBeDisabled();

    // Clicking again should not call API a second time
    fireEvent.click(screen.getByRole('button', { name: /Transmitting Inquiry/i }));
    expect(submitSpy).toHaveBeenCalledTimes(1);

    // Resolve promise
    resolvePromise!({
      success: true,
      data: { id: 'inq-1' },
      timestamp: new Date().toISOString(),
    });

    await waitFor(() => {
      expect(screen.getByTestId('inquiry-success-view')).toBeInTheDocument();
    });
  });

  it('displays uncertain outcome notice on timeout or network error advising user not to resubmit', async () => {
    vi.spyOn(inquiryApi, 'submitInquiry').mockRejectedValue(
      new inquiryApi.InquiryApiError('Timed out', { isTimeout: true }),
    );

    renderModal();

    fireEvent.change(screen.getByPlaceholderText('Alexander Wright'), {
      target: { value: 'Alexander Wright' },
    });
    fireEvent.change(screen.getByPlaceholderText('alexander@example.com'), {
      target: { value: 'alexander@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('+1 (555) 000-0000'), {
      target: { value: '+1 555-0199' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Please specify your questions/i), {
      target: { value: 'I am interested in acquiring this vehicle.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Submit Confidential Inquiry/i }));

    const alertBanner = await screen.findByRole('alert');
    expect(alertBanner).toHaveTextContent(
      'Your request timed out or encountered a network error. To prevent duplicate submissions, please do not resubmit immediately.',
    );
  });

  it('closes on Escape key when not submitting and calls onClose', () => {
    const onClose = vi.fn();
    renderModal({ onClose });

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('restores focus to triggerRef when closed', async () => {
    const button = document.createElement('button');
    document.body.appendChild(button);
    const triggerRef = { current: button };

    const onClose = vi.fn();
    renderModal({ onClose, triggerRef });

    const closeBtn = screen.getByLabelText('Close inquiry dialog');
    fireEvent.click(closeBtn);

    expect(onClose).toHaveBeenCalled();

    await waitFor(() => {
      expect(document.activeElement).toBe(button);
    });

    document.body.removeChild(button);
  });

  it('does not write customer personal information to console logs', async () => {
    const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    vi.spyOn(inquiryApi, 'submitInquiry').mockRejectedValue(
      new inquiryApi.InquiryApiError('Validation failed', { statusCode: 400 }),
    );

    renderModal();

    fireEvent.change(screen.getByPlaceholderText('Alexander Wright'), {
      target: { value: 'Secret Customer' },
    });
    fireEvent.change(screen.getByPlaceholderText('alexander@example.com'), {
      target: { value: 'secret@domain.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('+1 (555) 000-0000'), {
      target: { value: '+1 999-999-9999' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Please specify your questions/i), {
      target: { value: 'Confidential inquiry text' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Submit Confidential Inquiry/i }));

    await screen.findByRole('alert');

    const logged = [
      ...consoleLogSpy.mock.calls,
      ...consoleErrorSpy.mock.calls,
    ].flat().join(' ');

    expect(logged).not.toContain('Secret Customer');
    expect(logged).not.toContain('secret@domain.com');
    expect(logged).not.toContain('+1 999-999-9999');
    expect(logged).not.toContain('Confidential inquiry text');
  });
});
