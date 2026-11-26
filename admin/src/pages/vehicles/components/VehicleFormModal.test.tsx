import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { VehicleFormModal } from './VehicleFormModal';
import { I18nProvider } from '../../../i18n/I18nContext';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { vehicleApi } from '../../../api/vehicles';
import { Brand, Vehicle } from '../../../types';

vi.mock('../../../api/vehicles', () => ({
  vehicleApi: {
    createVehicle: vi.fn(),
    updateVehicle: vi.fn(),
  },
}));

describe('VehicleFormModal Component', () => {
  const mockBrands: Brand[] = [
    {
      id: 'brand-1',
      name: 'Porsche',
      slug: 'porsche',
      country: 'Germany',
      isPublished: true,
    },
  ];

  const mockVehicle: Vehicle = {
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
  };

  const mockOnClose = vi.fn();
  const mockOnSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  const renderModal = (props: { initialData?: Vehicle | null; locale?: 'en' | 'ar' } = {}) => {
    if (props.locale) {
      localStorage.setItem('ztr_admin_locale', props.locale);
    }
    return render(
      <I18nProvider>
        <VehicleFormModal
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
          initialData={props.initialData}
          brands={mockBrands}
        />
      </I18nProvider>,
    );
  };

  it('renders add vehicle modal with all 4 logical sections', () => {
    renderModal();

    expect(screen.getByText('Add New Vehicle')).toBeInTheDocument();
    expect(screen.getByText('Basic Information')).toBeInTheDocument();
    expect(screen.getByText('Pricing & Valuation')).toBeInTheDocument();
    expect(screen.getByText('Technical Specifications')).toBeInTheDocument();
    expect(screen.getByText('Publication & Showcase')).toBeInTheDocument();

    // Check fields
    expect(screen.getByLabelText(/manufacturer \/ brand/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/model name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/manufacturing year/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/vin/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/exterior paint finish/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/interior upholstery/i)).toBeInTheDocument();
  });

  it('validates required fields on empty submit', async () => {
    renderModal();

    // Clear model and submit
    const modelInput = screen.getByLabelText(/model name/i);
    fireEvent.change(modelInput, { target: { value: '' } });

    const submitBtn = screen.getByRole('button', { name: /create vehicle/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/model name is required/i)).toBeInTheDocument();
    });
    expect(vehicleApi.createVehicle).not.toHaveBeenCalled();
  });

  it('submits valid vehicle creation payload', async () => {
    vi.mocked(vehicleApi.createVehicle).mockResolvedValue(mockVehicle);

    renderModal();

    // Fill required fields
    fireEvent.change(screen.getByLabelText(/manufacturer \/ brand/i), {
      target: { value: 'brand-1' },
    });
    fireEvent.change(screen.getByLabelText(/model name/i), {
      target: { value: '911 GT3 RS' },
    });
    fireEvent.change(screen.getByLabelText(/manufacturing year/i), {
      target: { value: '2024' },
    });
    fireEvent.change(screen.getByLabelText(/exterior paint finish/i), {
      target: { value: 'GT Silver' },
    });
    fireEvent.change(screen.getByLabelText(/interior upholstery/i), {
      target: { value: 'Black' },
    });

    const submitBtn = screen.getByRole('button', { name: /create vehicle/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(vehicleApi.createVehicle).toHaveBeenCalledWith(
        expect.objectContaining({
          brandId: 'brand-1',
          model: '911 GT3 RS',
          year: 2024,
          exteriorColor: 'GT Silver',
          interiorColor: 'Black',
        }),
      );
      expect(mockOnSuccess).toHaveBeenCalled();
      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  it('prefills fields and updates vehicle in edit mode', async () => {
    vi.mocked(vehicleApi.updateVehicle).mockResolvedValue({
      ...mockVehicle,
      model: '911 GT3 RS Weissach',
    });

    renderModal({ initialData: mockVehicle });

    expect(screen.getByText('Edit Vehicle Specifications')).toBeInTheDocument();
    expect(screen.getByDisplayValue('911 GT3 RS')).toBeInTheDocument();
    expect(screen.getByDisplayValue('WP0AF2A97RS123456')).toBeInTheDocument();

    // Update model name
    const modelInput = screen.getByLabelText(/model name/i);
    fireEvent.change(modelInput, { target: { value: '911 GT3 RS Weissach' } });

    const saveBtn = screen.getByRole('button', { name: /save changes/i });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(vehicleApi.updateVehicle).toHaveBeenCalledWith(
        mockVehicle.id,
        expect.objectContaining({
          model: '911 GT3 RS Weissach',
        }),
      );
      expect(mockOnSuccess).toHaveBeenCalled();
      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  it('renders in Arabic RTL properly', () => {
    renderModal({ locale: 'ar' });

    expect(screen.getByText('إضافة مركبة جديدة')).toBeInTheDocument();
    expect(screen.getByText('المعلومات الأساسية')).toBeInTheDocument();
    expect(screen.getByText('الأسعار والتقييم')).toBeInTheDocument();
    expect(screen.getByText('المواصفات الفنية')).toBeInTheDocument();
    expect(screen.getByText('النشر والعرض')).toBeInTheDocument();
  });
});
