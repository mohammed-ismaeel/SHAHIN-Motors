import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { VehicleMediaModal } from './VehicleMediaModal';
import { I18nProvider } from '../../../i18n/I18nContext';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { vehicleApi } from '../../../api/vehicles';
import { Vehicle } from '../../../types';

vi.mock('../../../api/vehicles', () => ({
  vehicleApi: {
    uploadImages: vi.fn(),
    setPrimaryImage: vi.fn(),
    reorderImages: vi.fn(),
    deleteImage: vi.fn(),
  },
}));

describe('VehicleMediaModal Component', () => {
  const mockVehicleWithImages: Vehicle = {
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
    exteriorColor: 'GT Silver',
    interiorColor: 'Black',
    vin: 'WP0AF2A97RS123456',
    status: 'AVAILABLE',
    isFeatured: true,
    isPublished: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    brand: {
      id: 'brand-1',
      name: 'Porsche',
      slug: 'porsche',
      country: 'Germany',
      isPublished: true,
    },
    images: [
      {
        id: 'img-1',
        url: 'http://localhost:4000/uploads/vehicles/porsche-front.jpg',
        altText: '911 GT3 RS - Front',
        isPrimary: true,
        sortOrder: 0,
      },
      {
        id: 'img-2',
        url: 'http://localhost:4000/uploads/vehicles/porsche-rear.jpg',
        altText: '911 GT3 RS - Rear',
        isPrimary: false,
        sortOrder: 1,
      },
    ],
  };

  const mockVehicleNoImages: Vehicle = {
    ...mockVehicleWithImages,
    id: 'veh-2',
    images: [],
  };

  const mockOnClose = vi.fn();
  const mockOnSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  const renderModal = (props: { vehicle: Vehicle; locale?: 'en' | 'ar' }) => {
    if (props.locale) {
      localStorage.setItem('ztr_admin_locale', props.locale);
    }
    return render(
      <I18nProvider>
        <VehicleMediaModal
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
          vehicle={props.vehicle}
        />
      </I18nProvider>,
    );
  };

  it('renders dropzone and empty state when vehicle has no images', () => {
    renderModal({ vehicle: mockVehicleNoImages });

    expect(screen.getByText(/vehicle media gallery/i)).toBeInTheDocument();
    expect(screen.getByText(/click or drag image files here to upload/i)).toBeInTheDocument();
    expect(screen.getByText(/no photography uploaded yet/i)).toBeInTheDocument();
  });

  it('renders gallery with primary badge and images', () => {
    renderModal({ vehicle: mockVehicleWithImages });

    expect(screen.getAllByText(/primary showcase/i).length).toBeGreaterThan(0);
    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(2);
    expect(images[0]).toHaveAttribute('src', 'http://localhost:4000/uploads/vehicles/porsche-front.jpg?size=medium');
  });

  it('handles file selection and triggers uploadImages API', async () => {
    const uploadedImages = [
      {
        id: 'img-new',
        url: 'http://localhost:4000/uploads/vehicles/new.jpg',
        altText: 'New Photo',
        isPrimary: false,
        sortOrder: 2,
      },
    ];
    vi.mocked(vehicleApi.uploadImages).mockResolvedValue(uploadedImages);

    renderModal({ vehicle: mockVehicleWithImages });

    const file = new File(['dummy-bytes'], 'new-car.jpg', { type: 'image/jpeg' });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(vehicleApi.uploadImages).toHaveBeenCalledWith('veh-1', [file]);
      expect(mockOnSuccess).toHaveBeenCalledWith(expect.stringMatching(/images uploaded/i));
    });
  });

  it('sets non-primary image as primary', async () => {
    const updatedImages = [
      { ...mockVehicleWithImages.images[1], isPrimary: true },
      { ...mockVehicleWithImages.images[0], isPrimary: false },
    ];
    vi.mocked(vehicleApi.setPrimaryImage).mockResolvedValue(updatedImages);

    renderModal({ vehicle: mockVehicleWithImages });

    const setPrimaryBtn = screen.getByTitle(/set as primary/i);
    fireEvent.click(setPrimaryBtn);

    await waitFor(() => {
      expect(vehicleApi.setPrimaryImage).toHaveBeenCalledWith('veh-1', 'img-2');
      expect(mockOnSuccess).toHaveBeenCalledWith(expect.stringMatching(/primary showcase image updated/i));
    });
  });

  it('reorders images when move arrow is clicked', async () => {
    const reorderedImages = [
      mockVehicleWithImages.images[1],
      mockVehicleWithImages.images[0],
    ];
    vi.mocked(vehicleApi.reorderImages).mockResolvedValue(reorderedImages);

    renderModal({ vehicle: mockVehicleWithImages });

    // Move second image up (earlier)
    const moveEarlierButtons = screen.getAllByTitle(/move earlier/i);
    // Button for index 1 is enabled
    fireEvent.click(moveEarlierButtons[1]);

    await waitFor(() => {
      expect(vehicleApi.reorderImages).toHaveBeenCalledWith('veh-1', ['img-2', 'img-1']);
      expect(mockOnSuccess).toHaveBeenCalledWith(expect.stringMatching(/gallery order updated/i));
    });
  });

  it('requires confirmation before deleting an image', async () => {
    vi.mocked(vehicleApi.deleteImage).mockResolvedValue({ success: true, id: 'img-2', message: 'Deleted' });

    renderModal({ vehicle: mockVehicleWithImages });

    const deleteButtons = screen.getAllByTitle(/delete/i);
    fireEvent.click(deleteButtons[1]);

    // Confirmation button should appear
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /confirm/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /confirm/i }));

    await waitFor(() => {
      expect(vehicleApi.deleteImage).toHaveBeenCalledWith('veh-1', 'img-2');
      expect(mockOnSuccess).toHaveBeenCalledWith(expect.stringMatching(/image removed/i));
    });
  });

  it('renders in Arabic RTL properly', () => {
    renderModal({ vehicle: mockVehicleWithImages, locale: 'ar' });

    expect(screen.getByText(/معرض وسائط وصور المركبة/i)).toBeInTheDocument();
    expect(screen.getByText(/انقر أو اسحب ملفات الصور هنا لرفعها/i)).toBeInTheDocument();
    expect(screen.getAllByText(/الصورة الرئيسية/i).length).toBeGreaterThan(0);
  });
});
