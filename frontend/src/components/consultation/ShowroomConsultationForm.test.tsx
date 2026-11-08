import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { ShowroomConsultationForm } from './ShowroomConsultationForm';
import { Vehicle } from '@/lib/api/vehicles';
import * as inquiryApi from '@/lib/api/inquiries';
import enMessages from '../../../messages/en.json';
import arMessages from '../../../messages/ar.json';

const mockVehicles: Vehicle[] = [
  {
    id: 'veh-911-gt3-rs',
    brandId: 'brand-porsche',
    model: '911 GT3 RS',
    trim: 'Weissach Package',
    year: 2024,
    price: '285000',
    isPriceOnRequest: false,
    currency: 'USD',
    mileage: 1200,
    mileageUnit: 'km',
    bodyType: 'SUPERCAR',
    fuelType: 'PETROL',
    transmission: 'DUAL_CLUTCH',
    drivetrain: 'RWD',
    engineSize: '4.0L Boxer',
    powerHp: 518,
    exteriorColor: 'Ice Grey Metallic',
    interiorColor: 'Black',
    status: 'AVAILABLE',
    isFeatured: true,
    isPublished: true,
    specifications: null,
    descriptionEn: null,
    descriptionAr: null,
    createdAt: '2026-10-23T20:00:00.000Z',
    updatedAt: '2026-10-23T20:00:00.000Z',
    brand: {
      id: 'brand-porsche',
      name: 'Porsche',
      slug: 'porsche',
      logoUrl: null,
      country: 'Germany',
    },
    images: [],
    primaryImage: null,
  },
];

function renderForm(props: Partial<React.ComponentProps<typeof ShowroomConsultationForm>> = {}, locale = 'en') {
  const messages = locale === 'ar' ? arMessages : enMessages;
  const defaultProps = {
    vehicles: mockVehicles,
    locale,
    ...props,
  };

  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <ShowroomConsultationForm {...defaultProps} />
    </NextIntlClientProvider>,
  );
}

describe('ShowroomConsultationForm', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders with header, disclaimer, and accessible form labels', () => {
    renderForm();

    expect(screen.getByText('Request a Showroom Consultation')).toBeInTheDocument();
    expect(
      screen.getByText(/Submitting this form transmits an appointment request/i),
    ).toBeInTheDocument();

    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Phone Number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Preferred Date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Preferred Time Window/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Vehicle of Interest/i)).toBeInTheDocument();
  });

  it('renders all three appointment types and supports type switching', () => {
    renderForm();

    const typeGroup = screen.getByRole('radiogroup', { name: 'Appointment Type' });
    expect(typeGroup).toBeInTheDocument();

    const showroomBtn = screen.getByRole('radio', { name: /Showroom Consultation/i });
    const testDriveBtn = screen.getByRole('radio', { name: /VIP Vehicle Test Drive/i });
    const tradeInBtn = screen.getByRole('radio', { name: /Vehicle Appraisal & Trade/i });

    expect(showroomBtn).toHaveAttribute('aria-checked', 'true');
    expect(testDriveBtn).toHaveAttribute('aria-checked', 'false');
    expect(tradeInBtn).toHaveAttribute('aria-checked', 'false');

    // Switch to Test Drive
    fireEvent.click(testDriveBtn);
    expect(showroomBtn).toHaveAttribute('aria-checked', 'false');
    expect(testDriveBtn).toHaveAttribute('aria-checked', 'true');

    // Switch to Trade-In
    fireEvent.click(tradeInBtn);
    expect(testDriveBtn).toHaveAttribute('aria-checked', 'false');
    expect(tradeInBtn).toHaveAttribute('aria-checked', 'true');
  });

  it('renders Arabic translated form with RTL layout', () => {
    renderForm({}, 'ar');

    const container = screen.getByTestId('showroom-consultation-form-container');
    expect(container).toHaveAttribute('dir', 'rtl');

    expect(screen.getByText('طلب موعد استشارة في المعرض')).toBeInTheDocument();
    expect(screen.getByText('استشارة صالة العرض')).toBeInTheDocument();
    expect(screen.getByText('تجربة قيادة VIP')).toBeInTheDocument();
    expect(screen.getByText('تقييم واستبدال المركبة')).toBeInTheDocument();
    expect(screen.getByLabelText(/الاسم الكامل/i)).toBeInTheDocument();
  });

  it('validates required fields, email format, and shows localized error messages', async () => {
    renderForm();

    const submitBtn = screen.getByRole('button', { name: /Submit Appointment Request/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText('Full name is required (minimum 2 characters).')).toBeInTheDocument();
    expect(screen.getByText('A valid email address is required.')).toBeInTheDocument();
    expect(screen.getByText('A valid telephone number is required.')).toBeInTheDocument();
    expect(screen.getByText('Please select a preferred appointment date.')).toBeInTheDocument();
  });

  it('submits valid appointment request with correct payload, omitting unselected vehicle and empty notes', async () => {
    const submitSpy = vi.spyOn(inquiryApi, 'submitAppointment').mockResolvedValue({
      success: true,
      data: {
        id: 'apt-real-999',
        vehicleId: null,
        customerName: 'Alexander Wright',
        email: 'alexander@example.com',
        phone: '+1 555-0199',
        type: 'SHOWROOM_CONSULTATION',
        appointmentDate: '2026-11-10T10:00:00.000Z',
        timeSlot: 'Morning (10:00 AM – 12:00 PM)',
        notes: null,
        status: 'REQUESTED',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });

    renderForm();

    fireEvent.change(screen.getByPlaceholderText('Alexander Wright'), {
      target: { value: 'Alexander Wright' },
    });
    fireEvent.change(screen.getByPlaceholderText('alexander@example.com'), {
      target: { value: 'alexander@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('+1 (555) 000-0000'), {
      target: { value: '+1 555-0199' },
    });
    fireEvent.change(screen.getByLabelText(/Preferred Date/i), {
      target: { value: '2026-11-10' },
    });

    const submitBtn = screen.getByRole('button', { name: /Submit Appointment Request/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          customerName: 'Alexander Wright',
          email: 'alexander@example.com',
          phone: '+1 555-0199',
          type: 'SHOWROOM_CONSULTATION',
          appointmentDate: '2026-11-10T10:00:00.000Z',
          timeSlot: 'Morning (10:00 AM – 12:00 PM)',
          vehicleId: undefined, // omitted because no vehicle was selected
          notes: undefined, // omitted because notes were empty
        }),
      );
    });

    // Confirmation screen verification: semantics explicitly state REQUESTED, not confirmed
    expect(await screen.findByTestId('consultation-success-view')).toBeInTheDocument();
    expect(screen.getByText('Status: Request Pending Confirmation')).toBeInTheDocument();
    expect(screen.getByText('Appointment Request Transmitted')).toBeInTheDocument();
    expect(screen.getByText(/advisor will review the schedule and contact you directly/i)).toBeInTheDocument();
  });

  it('correctly passes selected vehicleId and notes when provided', async () => {
    const submitSpy = vi.spyOn(inquiryApi, 'submitAppointment').mockResolvedValue({
      success: true,
      data: {
        id: 'apt-testdrive-123',
        vehicleId: 'veh-911-gt3-rs',
        customerName: 'Lady Catherine Vance',
        email: 'catherine@example.com',
        phone: '+1 555-9876',
        type: 'TEST_DRIVE',
        appointmentDate: '2026-11-12T10:00:00.000Z',
        timeSlot: 'Afternoon (3:00 PM – 5:00 PM)',
        notes: 'Please ensure car is prepped with track tires.',
        status: 'REQUESTED',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });

    renderForm();

    // Select TEST_DRIVE
    fireEvent.click(screen.getByRole('radio', { name: /VIP Vehicle Test Drive/i }));

    fireEvent.change(screen.getByPlaceholderText('Alexander Wright'), {
      target: { value: 'Lady Catherine Vance' },
    });
    fireEvent.change(screen.getByPlaceholderText('alexander@example.com'), {
      target: { value: 'catherine@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('+1 (555) 000-0000'), {
      target: { value: '+1 555-9876' },
    });
    fireEvent.change(screen.getByLabelText(/Preferred Date/i), {
      target: { value: '2026-11-12' },
    });
    fireEvent.change(screen.getByLabelText(/Preferred Time Window/i), {
      target: { value: 'Afternoon (3:00 PM – 5:00 PM)' },
    });

    // Select Vehicle
    fireEvent.change(screen.getByLabelText(/Vehicle of Interest/i), {
      target: { value: 'veh-911-gt3-rs' },
    });

    // Enter Notes
    fireEvent.change(screen.getByPlaceholderText(/Please share any specific vehicle interests/i), {
      target: { value: 'Please ensure car is prepped with track tires.' },
    });

    const submitBtn = screen.getByRole('button', { name: /Submit Appointment Request/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'TEST_DRIVE',
          vehicleId: 'veh-911-gt3-rs',
          notes: 'Please ensure car is prepped with track tires.',
        }),
      );
    });

    expect(await screen.findByTestId('consultation-success-view')).toBeInTheDocument();
  });

  it('prevents duplicate submissions while in-flight', async () => {
    let resolvePromise: (value: any) => void;
    const pendingPromise = new Promise((resolve) => {
      resolvePromise = resolve;
    });

    const submitSpy = vi.spyOn(inquiryApi, 'submitAppointment').mockReturnValue(pendingPromise as any);

    renderForm();

    fireEvent.change(screen.getByPlaceholderText('Alexander Wright'), {
      target: { value: 'Alexander Wright' },
    });
    fireEvent.change(screen.getByPlaceholderText('alexander@example.com'), {
      target: { value: 'alexander@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('+1 (555) 000-0000'), {
      target: { value: '+1 555-0199' },
    });
    fireEvent.change(screen.getByLabelText(/Preferred Date/i), {
      target: { value: '2026-11-10' },
    });

    const submitBtn = screen.getByRole('button', { name: /Submit Appointment Request/i });
    fireEvent.click(submitBtn);

    // Button should be disabled during in-flight submission
    expect(screen.getByRole('button', { name: /Submitting Appointment Request/i })).toBeDisabled();

    // Secondary click should be ignored
    fireEvent.click(screen.getByRole('button', { name: /Submitting Appointment Request/i }));
    expect(submitSpy).toHaveBeenCalledTimes(1);

    resolvePromise!({
      success: true,
      data: { id: 'apt-1' },
      timestamp: new Date().toISOString(),
    });

    await waitFor(() => {
      expect(screen.getByTestId('consultation-success-view')).toBeInTheDocument();
    });
  });

  it('displays uncertain outcome notice on timeout or network error', async () => {
    vi.spyOn(inquiryApi, 'submitAppointment').mockRejectedValue(
      new inquiryApi.InquiryApiError('Timed out', { isTimeout: true }),
    );

    renderForm();

    fireEvent.change(screen.getByPlaceholderText('Alexander Wright'), {
      target: { value: 'Alexander Wright' },
    });
    fireEvent.change(screen.getByPlaceholderText('alexander@example.com'), {
      target: { value: 'alexander@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('+1 (555) 000-0000'), {
      target: { value: '+1 555-0199' },
    });
    fireEvent.change(screen.getByLabelText(/Preferred Date/i), {
      target: { value: '2026-11-10' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Submit Appointment Request/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'Your request timed out or encountered a network error. To prevent duplicate submissions, please do not resubmit immediately.',
    );
  });

  it('does not leak customer personal information to console logs', async () => {
    const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    vi.spyOn(inquiryApi, 'submitAppointment').mockRejectedValue(
      new inquiryApi.InquiryApiError('Server error', { statusCode: 500 }),
    );

    renderForm();

    fireEvent.change(screen.getByPlaceholderText('Alexander Wright'), {
      target: { value: 'Secret VIP Client' },
    });
    fireEvent.change(screen.getByPlaceholderText('alexander@example.com'), {
      target: { value: 'secretvip@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('+1 (555) 000-0000'), {
      target: { value: '+1 555-999-8888' },
    });
    fireEvent.change(screen.getByLabelText(/Preferred Date/i), {
      target: { value: '2026-11-10' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Submit Appointment Request/i }));

    await screen.findByRole('alert');

    const logged = [
      ...consoleLogSpy.mock.calls,
      ...consoleErrorSpy.mock.calls,
    ].flat().join(' ');

    expect(logged).not.toContain('Secret VIP Client');
    expect(logged).not.toContain('secretvip@example.com');
    expect(logged).not.toContain('+1 555-999-8888');
  });
});
