import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { VehiclesPage } from './VehiclesPage';
import { I18nProvider } from '../../i18n/I18nContext';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { vehicleApi } from '../../api/vehicles';
import { Vehicle, Brand } from '../../types';

vi.mock('../../api/vehicles', () => ({
  vehicleApi: {
    getBrands: vi.fn(),
    getVehicles: vi.fn(),
    createVehicle: vi.fn(),
    updateVehicle: vi.fn(),
    deleteVehicle: vi.fn(),
    publishVehicle: vi.fn(),
  },
}));

describe('VehiclesPage Component', () => {
  let queryClient: QueryClient;

  const mockBrands: Brand[] = [
    {
      id: 'brand-1',
      name: 'Porsche',
      slug: 'porsche',
      country: 'Germany',
      isPublished: true,
    },
    {
      id: 'brand-2',
      name: 'Ferrari',
      slug: 'ferrari',
      country: 'Italy',
      isPublished: false,
    },
  ];

  const mockVehicles: Vehicle[] = [
    {
      id: 'veh-1',
      brandId: 'brand-1',
      model: '911 GT3 RS',
      trim: 'Weissach Package',
      year: 2024,
      price: '295000',
      isPriceOnRequest: false,
      currency: 'USD',
      mileage: 1200,
      mileageUnit: 'km',
      bodyType: 'COUPE',
      fuelType: 'PETROL',
      transmission: 'DUAL_CLUTCH',
      drivetrain: 'RWD',
      exteriorColor: 'GT Silver',
      interiorColor: 'Black',
      vin: 'WP0AF2A97RS123456',
      status: 'AVAILABLE',
      isFeatured: true,
      isPublished: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      brand: mockBrands[0],
      images: [],
      primaryImage: null,
      _count: { inquiries: 0, appointments: 0, images: 0 },
    },
    {
      id: 'veh-2',
      brandId: 'brand-2',
      model: 'SF90 Stradale',
      trim: '',
      year: 2023,
      price: null,
      isPriceOnRequest: true,
      currency: 'USD',
      mileage: 800,
      mileageUnit: 'km',
      bodyType: 'SUPERCAR',
      fuelType: 'HYBRID',
      transmission: 'DUAL_CLUTCH',
      drivetrain: 'AWD',
      exteriorColor: 'Rosso Corsa',
      interiorColor: 'Nero',
      vin: 'ZFF88NHT0P0123456',
      status: 'RESERVED',
      isFeatured: false,
      isPublished: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      brand: mockBrands[1],
      images: [],
      primaryImage: null,
      _count: { inquiries: 2, appointments: 1, images: 1 },
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });

    vi.mocked(vehicleApi.getBrands).mockResolvedValue(mockBrands);
    vi.mocked(vehicleApi.getVehicles).mockResolvedValue({
      items: mockVehicles,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });
  });

  const renderComponent = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <I18nProvider>
            <VehiclesPage />
          </I18nProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

  it('renders vehicle list, headers, and actions correctly', async () => {
    renderComponent();

    // Verify page header
    expect(screen.getByText('Vehicle Inventory')).toBeInTheDocument();
    expect(screen.getByText('Add Vehicle')).toBeInTheDocument();

    // Wait for vehicle rows to appear
    await waitFor(() => {
      expect(screen.getByText('911 GT3 RS')).toBeInTheDocument();
      expect(screen.getByText('SF90 Stradale')).toBeInTheDocument();
    });

    // Check VIN rendered for admin
    expect(screen.getByText('WP0AF2A97RS123456')).toBeInTheDocument();
    expect(screen.getByText('ZFF88NHT0P0123456')).toBeInTheDocument();

    // Check Price on Request badge
    expect(screen.getByText('Price on Request')).toBeInTheDocument();
  });

  it('triggers search with debounce when typing in search input', async () => {
    renderComponent();

    const searchInput = screen.getByPlaceholderText(/search by model/i);
    fireEvent.change(searchInput, { target: { value: 'GT3' } });

    await waitFor(
      () => {
        expect(vehicleApi.getVehicles).toHaveBeenCalledWith(
          expect.objectContaining({ search: 'GT3' }),
        );
      },
      { timeout: 1000 },
    );
  });

  it('applies brand and status filters', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getAllByText('Porsche').length).toBeGreaterThan(0);
    });

    // Change brand filter
    const brandSelect = screen.getByDisplayValue(/all brands/i);
    fireEvent.change(brandSelect, { target: { value: 'brand-1' } });

    await waitFor(() => {
      expect(vehicleApi.getVehicles).toHaveBeenCalledWith(
        expect.objectContaining({ brandId: 'brand-1' }),
      );
    });
  });

  it('toggles vehicle publication status', async () => {
    vi.mocked(vehicleApi.publishVehicle).mockResolvedValue({
      success: true,
      id: 'veh-1',
      isPublished: false,
      message: 'Unpublished',
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('911 GT3 RS')).toBeInTheDocument();
    });

    // Find the toggle button
    const unpublishButtons = screen.getAllByTitle(/unpublish/i);
    expect(unpublishButtons.length).toBeGreaterThan(0);
    fireEvent.click(unpublishButtons[0]);

    await waitFor(() => {
      expect(vehicleApi.publishVehicle).toHaveBeenCalledWith('veh-1', false);
    });
  });

  it('opens vehicle details modal when clicking a row', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('911 GT3 RS')).toBeInTheDocument();
    });

    // Click vehicle row
    fireEvent.click(screen.getByText('911 GT3 RS'));

    await waitFor(() => {
      expect(screen.getByText(/confidential admin vin/i)).toBeInTheDocument();
    });
  });

  it('handles vehicle deletion with HTTP 409 Conflict', async () => {
    const error409 = {
      isAxiosError: true,
      response: {
        status: 409,
        data: {
          message:
            'Cannot delete vehicle: referenced by 2 inquiry(ies) and 1 appointment(s).',
        },
      },
    };
    vi.mocked(vehicleApi.deleteVehicle).mockRejectedValue(error409);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('SF90 Stradale')).toBeInTheDocument();
    });

    // Click delete on the second vehicle
    const deleteButtons = screen.getAllByTitle(/delete/i);
    fireEvent.click(deleteButtons[1]);

    // Confirmation dialog should open
    await waitFor(() => {
      expect(screen.getByText(/are you sure you want to permanently delete/i)).toBeInTheDocument();
    });

    // Click confirm delete button
    const confirmButton = screen.getByRole('button', { name: /delete vehicle/i });
    fireEvent.click(confirmButton);

    // Expect 409 conflict message to be shown
    await waitFor(() => {
      expect(screen.getAllByText(/cannot delete vehicle/i).length).toBeGreaterThan(0);
      expect(
        screen.getByText(/referenced by 2 inquiry\(ies\) and 1 appointment\(s\)/i),
      ).toBeInTheDocument();
    });
  });

  it('handles loading and empty states', async () => {
    vi.mocked(vehicleApi.getVehicles).mockResolvedValueOnce({
      items: [],
      meta: { total: 0, page: 1, limit: 10, totalPages: 1 },
    });

    renderComponent();

    await waitFor(() => {
      expect(
        screen.getByText(/no vehicles match your current filter criteria/i),
      ).toBeInTheDocument();
    });
  });

  it('handles error state and provides retry functionality', async () => {
    vi.mocked(vehicleApi.getVehicles).mockRejectedValueOnce(new Error('Network Error'));

    renderComponent();

    await waitFor(() => {
      expect(
        screen.getByText(/unable to load vehicle inventory from backend/i),
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    });
  });
});
