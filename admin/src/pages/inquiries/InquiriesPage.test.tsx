import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '../../i18n/I18nContext';
import { InquiriesPage } from './InquiriesPage';
import { inquiriesApi } from '../../api/inquiries';
import { vehicleApi } from '../../api/vehicles';
import { Inquiry } from '../../types';

vi.mock('../../api/inquiries', () => ({
  inquiriesApi: {
    getInquiries: vi.fn(),
    getInquiry: vi.fn(),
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

const mockInquiries: Inquiry[] = [
  {
    id: 'inq-1',
    customerName: 'Sheikh Mohammed',
    email: 'mohammed@example.com',
    phone: '+971501234567',
    message: 'Interested in configuring this GT3 RS with custom PTS color.',
    preferredContactMethod: 'EMAIL',
    status: 'PENDING',
    notes: 'High net worth client, requested callback.',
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
    id: 'inq-2',
    customerName: 'Rashid Al Nuaimi',
    email: 'rashid@example.com',
    phone: '+971509876543',
    message: 'Do you offer consignment services for rare hypercars?',
    preferredContactMethod: 'PHONE',
    status: 'CONTACTED',
    notes: null,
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

const renderInquiriesPage = () => {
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
        <InquiriesPage />
      </I18nProvider>
    </QueryClientProvider>,
  );
};

describe('InquiriesPage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(vehicleApi.getVehicles).mockResolvedValue(mockVehiclesDropdown);
  });

  it('renders page header, title, and refresh button', async () => {
    vi.mocked(inquiriesApi.getInquiries).mockResolvedValueOnce({
      items: mockInquiries,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    renderInquiriesPage();

    expect(screen.getByText('Customer Inquiries')).toBeInTheDocument();
    expect(screen.getByText('Refresh')).toBeInTheDocument();
  });

  it('renders inquiries list with customer, vehicle, status, and actions', async () => {
    vi.mocked(inquiriesApi.getInquiries).mockResolvedValueOnce({
      items: mockInquiries,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    renderInquiriesPage();

    await waitFor(() => {
      expect(screen.getByText('Sheikh Mohammed')).toBeInTheDocument();
      expect(screen.getByText('Rashid Al Nuaimi')).toBeInTheDocument();
    });

    // Check emails and phones
    expect(screen.getByText('mohammed@example.com')).toBeInTheDocument();
    expect(screen.getByText('+971501234567')).toBeInTheDocument();
    expect(screen.getByText('rashid@example.com')).toBeInTheDocument();

    // Check vehicle display and general inquiry fallback
    expect(screen.getAllByText('2024 Porsche 911 GT3 RS').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('General Showroom Inquiry')).toBeInTheDocument();

    // Check status badges
    expect(screen.getAllByText('Pending').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Contacted').length).toBeGreaterThanOrEqual(1);
  });

  it('debounces search input and calls inquiriesApi with search term', async () => {
    vi.mocked(inquiriesApi.getInquiries).mockResolvedValue({
      items: [mockInquiries[0]],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    renderInquiriesPage();

    const searchInput = screen.getByPlaceholderText('Search name, email, or phone...');
    fireEvent.change(searchInput, { target: { value: 'Sheikh' } });

    await waitFor(
      () => {
        expect(inquiriesApi.getInquiries).toHaveBeenCalledWith(
          expect.objectContaining({ search: 'Sheikh' }),
        );
      },
      { timeout: 1500 },
    );
  });

  it('filters by status when status select dropdown is changed', async () => {
    vi.mocked(inquiriesApi.getInquiries).mockResolvedValue({
      items: [mockInquiries[0]],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    renderInquiriesPage();

    const selects = screen.getAllByRole('combobox');
    const statusSelect = selects[0]; // first dropdown is status

    fireEvent.change(statusSelect, { target: { value: 'PENDING' } });

    await waitFor(() => {
      expect(inquiriesApi.getInquiries).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'PENDING' }),
      );
    });
  });

  it('displays empty state when no inquiries match filters', async () => {
    vi.mocked(inquiriesApi.getInquiries).mockResolvedValueOnce({
      items: [],
      meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
    });

    renderInquiriesPage();

    await waitFor(() => {
      expect(
        screen.getByText('No customer inquiries found matching your filters.'),
      ).toBeInTheDocument();
    });
  });

  it('displays error state with retry button on query failure', async () => {
    vi.mocked(inquiriesApi.getInquiries).mockRejectedValueOnce(
      new Error('Failed to fetch inquiries'),
    );

    renderInquiriesPage();

    await waitFor(() => {
      expect(screen.getByText('Failed to fetch inquiries')).toBeInTheDocument();
      expect(screen.getByText('Retry')).toBeInTheDocument();
    });
  });

  it('opens InquiryDetailsModal when view details button is clicked', async () => {
    vi.mocked(inquiriesApi.getInquiries).mockResolvedValueOnce({
      items: mockInquiries,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    renderInquiriesPage();

    await waitFor(() => {
      expect(screen.getByText('Sheikh Mohammed')).toBeInTheDocument();
    });

    const viewButtons = screen.getAllByTitle('View Details');
    fireEvent.click(viewButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Inquiry Details')).toBeInTheDocument();
      expect(screen.getByText(/PTS color/i)).toBeInTheDocument();
      expect(
        screen.getAllByText('High net worth client, requested callback.').length,
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it('opens InquiryStatusModal with valid permitted transitions when change status is clicked', async () => {
    vi.mocked(inquiriesApi.getInquiries).mockResolvedValueOnce({
      items: mockInquiries,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    renderInquiriesPage();

    await waitFor(() => {
      expect(screen.getByText('Sheikh Mohammed')).toBeInTheDocument();
    });

    // Sheikh Mohammed is PENDING -> Allowed transitions: CONTACTED, IN_PROGRESS, RESOLVED, CLOSED
    const statusButtons = screen.getAllByTitle('Change Status');
    fireEvent.click(statusButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Update Status')).toBeInTheDocument();
      expect(screen.getByText('Select New Status')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /contacted/i })).toBeInTheDocument();
    });
  });
});
