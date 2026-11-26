import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '../../i18n/I18nContext';
import { AppointmentsPage } from './AppointmentsPage';
import { appointmentsApi } from '../../api/appointments';
import { vehicleApi } from '../../api/vehicles';
import { Appointment } from '../../types';

vi.mock('../../api/appointments', () => ({
  appointmentsApi: {
    getAppointments: vi.fn(),
    getAppointment: vi.fn(),
    updateStatus: vi.fn(),
    updateNotes: vi.fn(),
  },
}));

vi.mock('../../api/vehicles', () => ({
  vehicleApi: {
    getVehicles: vi.fn(),
    getBrands: vi.fn(),
  },
}));

const mockAppointments: Appointment[] = [
  {
    id: 'apt-1',
    customerName: 'Tariq Al-Mansoor',
    email: 'tariq@example.com',
    phone: '+971501112233',
    type: 'TEST_DRIVE',
    appointmentDate: new Date().toISOString(), // Today
    timeSlot: '10:00 AM - 11:30 AM',
    notes: 'Interested in track configuration test drive.',
    internalNotes: 'VIP client, prepare coffee & executive presentation',
    status: 'REQUESTED',
    vehicleId: 'veh-1',
    vehicle: {
      id: 'veh-1',
      model: '911 GT3 RS',
      trim: 'Weissach Package',
      year: 2024,
      price: '295000',
      currency: 'USD',
      isPublished: true,
      brand: {
        id: 'brand-1',
        name: 'Porsche',
        slug: 'porsche',
        logoUrl: null,
      },
      images: [
        {
          id: 'img-1',
          url: '/api/v1/media/vehicles/img-1.webp',
          altText: 'Porsche GT3 RS Front',
          isPrimary: true,
        },
      ],
    },
    createdAt: '2026-03-01T10:00:00.000Z',
    updatedAt: '2026-03-01T10:00:00.000Z',
  },
  {
    id: 'apt-2',
    customerName: 'Fatima Al-Zahra',
    email: 'fatima@example.com',
    phone: '+971502223344',
    type: 'SHOWROOM_CONSULTATION',
    appointmentDate: '2026-12-15T10:00:00.000Z',
    timeSlot: '02:00 PM - 03:00 PM',
    notes: null,
    internalNotes: null,
    status: 'CONFIRMED',
    vehicleId: null,
    vehicle: null,
    createdAt: '2026-03-02T12:30:00.000Z',
    updatedAt: '2026-03-02T14:00:00.000Z',
  },
];

const mockVehiclesDropdown = {
  items: [
    {
      id: 'veh-1',
      brandId: 'brand-1',
      model: '911 GT3 RS',
      trim: 'Weissach Package',
      year: 2024,
      price: '295000',
      isPriceOnRequest: false,
      currency: 'USD',
      mileage: 100,
      mileageUnit: 'km',
      bodyType: 'COUPE' as const,
      fuelType: 'PETROL' as const,
      transmission: 'DUAL_CLUTCH' as const,
      exteriorColor: 'GT Silver',
      interiorColor: 'Black',
      status: 'AVAILABLE' as const,
      isFeatured: true,
      isPublished: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      brand: {
        id: 'brand-1',
        name: 'Porsche',
        slug: 'porsche',
        country: 'Germany',
        isPublished: true,
      },
      images: [],
    },
  ],
  meta: { total: 1, page: 1, limit: 100, totalPages: 1 },
};

const renderAppointmentsPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AppointmentsPage />
      </I18nProvider>
    </QueryClientProvider>,
  );
};

describe('AppointmentsPage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(vehicleApi.getVehicles).mockResolvedValue(mockVehiclesDropdown);
  });

  it('renders page header, title, and quick view tabs', async () => {
    vi.mocked(appointmentsApi.getAppointments).mockResolvedValue({
      items: mockAppointments,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    renderAppointmentsPage();

    expect(screen.getByText('VIP Appointments & Test Drives')).toBeInTheDocument();
    expect(screen.getByText('Refresh')).toBeInTheDocument();
    expect(screen.getByText('Upcoming')).toBeInTheDocument();
    expect(screen.getByText('Today')).toBeInTheDocument();
    expect(screen.getByText('Past')).toBeInTheDocument();
    expect(screen.getByText('All Appointments')).toBeInTheDocument();
  });

  it('renders appointments list with customer, type badge, vehicle, date, and status', async () => {
    vi.mocked(appointmentsApi.getAppointments).mockResolvedValue({
      items: mockAppointments,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    renderAppointmentsPage();

    await waitFor(() => {
      expect(screen.getByText('Tariq Al-Mansoor')).toBeInTheDocument();
      expect(screen.getByText('Fatima Al-Zahra')).toBeInTheDocument();
    });

    // Check emails and phones
    expect(screen.getByText('tariq@example.com')).toBeInTheDocument();
    expect(screen.getByText('+971501112233')).toBeInTheDocument();
    expect(screen.getByText('fatima@example.com')).toBeInTheDocument();

    // Check type badges
    expect(screen.getAllByText('VIP Test Drive').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Showroom Consultation').length).toBeGreaterThanOrEqual(1);

    // Check vehicle display and general inquiry fallback
    expect(screen.getAllByText('2024 Porsche 911 GT3 RS').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('General Showroom Inquiry')).toBeInTheDocument();

    // Check time slot
    expect(screen.getByText('10:00 AM - 11:30 AM')).toBeInTheDocument();
    expect(screen.getByText('02:00 PM - 03:00 PM')).toBeInTheDocument();

    // Check status badges
    expect(screen.getAllByText('Requested').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Confirmed').length).toBeGreaterThanOrEqual(1);

    // Check TODAY badge for today's appointment
    expect(screen.getByText('TODAY')).toBeInTheDocument();
  });

  it('switches quick view tabs and applies appropriate date and sorting params', async () => {
    vi.mocked(appointmentsApi.getAppointments).mockResolvedValue({
      items: mockAppointments,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    renderAppointmentsPage();

    // Switch to "Today" tab
    const todayTab = screen.getByRole('button', { name: 'Today' });
    fireEvent.click(todayTab);

    await waitFor(() => {
      expect(appointmentsApi.getAppointments).toHaveBeenCalledWith(
        expect.objectContaining({
          sortBy: 'appointmentDate',
          sortOrder: 'asc',
          startDate: expect.any(String),
          endDate: expect.any(String),
        }),
      );
    });

    // Switch to "Past" tab
    const pastTab = screen.getByRole('button', { name: 'Past' });
    fireEvent.click(pastTab);

    await waitFor(() => {
      expect(appointmentsApi.getAppointments).toHaveBeenCalledWith(
        expect.objectContaining({
          sortBy: 'appointmentDate',
          sortOrder: 'desc',
          endDate: expect.any(String),
        }),
      );
    });
  });

  it('debounces search input and calls appointmentsApi with search query', async () => {
    vi.mocked(appointmentsApi.getAppointments).mockResolvedValue({
      items: [mockAppointments[0]],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    renderAppointmentsPage();

    const searchInput = screen.getByPlaceholderText('Search customer name, email, or phone...');
    fireEvent.change(searchInput, { target: { value: 'Tariq' } });

    await waitFor(
      () => {
        expect(appointmentsApi.getAppointments).toHaveBeenCalledWith(
          expect.objectContaining({ search: 'Tariq' }),
        );
      },
      { timeout: 1500 },
    );
  });

  it('filters by status when status select dropdown is changed', async () => {
    vi.mocked(appointmentsApi.getAppointments).mockResolvedValue({
      items: [mockAppointments[0]],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    renderAppointmentsPage();

    const selects = screen.getAllByRole('combobox');
    const statusSelect = selects[0]; // first dropdown is status

    fireEvent.change(statusSelect, { target: { value: 'REQUESTED' } });

    await waitFor(() => {
      expect(appointmentsApi.getAppointments).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'REQUESTED' }),
      );
    });
  });

  it('filters by appointment type when type select dropdown is changed', async () => {
    vi.mocked(appointmentsApi.getAppointments).mockResolvedValue({
      items: [mockAppointments[0]],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    renderAppointmentsPage();

    const selects = screen.getAllByRole('combobox');
    const typeSelect = selects[1]; // second dropdown is type

    fireEvent.change(typeSelect, { target: { value: 'TEST_DRIVE' } });

    await waitFor(() => {
      expect(appointmentsApi.getAppointments).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'TEST_DRIVE' }),
      );
    });
  });

  it('displays empty state when no appointments match filters', async () => {
    vi.mocked(appointmentsApi.getAppointments).mockResolvedValue({
      items: [],
      meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
    });

    renderAppointmentsPage();

    await waitFor(() => {
      expect(
        screen.getByText('No showroom appointments found matching your filters.'),
      ).toBeInTheDocument();
    });
  });

  it('displays error state with retry button on query failure', async () => {
    vi.mocked(appointmentsApi.getAppointments).mockRejectedValue(
      new Error('Failed to fetch appointments'),
    );

    renderAppointmentsPage();

    await waitFor(() => {
      expect(screen.getByText('Failed to fetch appointments')).toBeInTheDocument();
      expect(screen.getByText('Retry')).toBeInTheDocument();
    });
  });

  it('opens AppointmentDetailsModal when view details button is clicked, cleanly separating customer message from internal notes', async () => {
    vi.mocked(appointmentsApi.getAppointments).mockResolvedValueOnce({
      items: mockAppointments,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    renderAppointmentsPage();

    await waitFor(() => {
      expect(screen.getByText('Tariq Al-Mansoor')).toBeInTheDocument();
    });

    const viewButtons = screen.getAllByTitle('View Details');
    fireEvent.click(viewButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Appointment Details')).toBeInTheDocument();
      expect(screen.getByText('Customer Message / Special Requests')).toBeInTheDocument();
      expect(screen.getByText('Interested in track configuration test drive.')).toBeInTheDocument();
      expect(screen.getByText('Internal Showroom Notes')).toBeInTheDocument();
      expect(
        screen.getAllByText('VIP client, prepare coffee & executive presentation').length,
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it('opens AppointmentStatusModal with valid permitted transitions when update status is clicked', async () => {
    vi.mocked(appointmentsApi.getAppointments).mockResolvedValueOnce({
      items: mockAppointments,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    renderAppointmentsPage();

    await waitFor(() => {
      expect(screen.getByText('Tariq Al-Mansoor')).toBeInTheDocument();
    });

    // Tariq is REQUESTED -> Allowed transitions: CONFIRMED, CANCELLED, COMPLETED
    const statusButtons = screen.getAllByTitle('Update Status');
    fireEvent.click(statusButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Select New Appointment Status')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /confirmed/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /completed/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /cancelled/i })).toBeInTheDocument();
    });
  });
});
