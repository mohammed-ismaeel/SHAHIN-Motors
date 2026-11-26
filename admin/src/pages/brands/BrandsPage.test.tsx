import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '../../i18n/I18nContext';
import { BrandsPage } from './BrandsPage';
import { brandsApi } from '../../api/brands';
import { Brand } from '../../types';

vi.mock('../../api/brands', () => ({
  brandsApi: {
    getBrands: vi.fn(),
    getAllBrands: vi.fn(),
    getBrand: vi.fn(),
    createBrand: vi.fn(),
    updateBrand: vi.fn(),
    deleteBrand: vi.fn(),
    publishBrand: vi.fn(),
    uploadBrandLogo: vi.fn(),
  },
}));

const mockBrands: Brand[] = [
  {
    id: 'b-1',
    name: 'Ferrari',
    slug: 'ferrari',
    country: 'Italy',
    logoUrl: '/uploads/brands/ferrari.webp',
    description: 'Italian luxury sports car manufacturer',
    isPublished: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    _count: { vehicles: 5 },
  },
  {
    id: 'b-2',
    name: 'Aston Martin',
    slug: 'aston-martin',
    country: 'United Kingdom',
    logoUrl: null,
    description: 'British ultra-luxury sports car maker',
    isPublished: false,
    createdAt: '2026-01-02T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    _count: { vehicles: 0 },
  },
];

const renderBrandsPage = () => {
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
        <BrandsPage />
      </I18nProvider>
    </QueryClientProvider>,
  );
};

describe('BrandsPage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders page header, title, and add button', async () => {
    vi.mocked(brandsApi.getBrands).mockResolvedValueOnce({
      items: mockBrands,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    renderBrandsPage();

    expect(screen.getByText('Automotive Brands')).toBeInTheDocument();
    expect(screen.getByText('Add Brand')).toBeInTheDocument();
  });

  it('renders list of brands with details', async () => {
    vi.mocked(brandsApi.getBrands).mockResolvedValueOnce({
      items: mockBrands,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    renderBrandsPage();

    await waitFor(() => {
      expect(screen.getByText('Ferrari')).toBeInTheDocument();
      expect(screen.getByText('Aston Martin')).toBeInTheDocument();
    });

    expect(screen.getByText('Italy')).toBeInTheDocument();
    expect(screen.getByText('United Kingdom')).toBeInTheDocument();
    expect(screen.getByText('ferrari')).toBeInTheDocument();
    expect(screen.getByText('aston-martin')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('Published')).toBeInTheDocument();
    expect(screen.getByText('Draft / Unpublished')).toBeInTheDocument();
  });

  it('filters by publication status when status filter buttons are clicked', async () => {
    vi.mocked(brandsApi.getBrands).mockResolvedValue({
      items: mockBrands,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    renderBrandsPage();

    await waitFor(() => {
      expect(screen.getByText('Ferrari')).toBeInTheDocument();
    });

    const publishedFilterBtn = screen.getByText('Published Only');
    fireEvent.click(publishedFilterBtn);

    await waitFor(() => {
      expect(brandsApi.getBrands).toHaveBeenCalledWith(
        expect.objectContaining({ isPublished: true }),
      );
    });

    const draftFilterBtn = screen.getByText('Draft Only');
    fireEvent.click(draftFilterBtn);

    await waitFor(() => {
      expect(brandsApi.getBrands).toHaveBeenCalledWith(
        expect.objectContaining({ isPublished: false }),
      );
    });
  });

  it('handles search input with debounced API call', async () => {
    vi.mocked(brandsApi.getBrands).mockResolvedValue({
      items: [mockBrands[0]],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    renderBrandsPage();

    const searchInput = screen.getByPlaceholderText('Search manufacturers...');
    fireEvent.change(searchInput, { target: { value: 'Ferrari' } });

    await waitFor(
      () => {
        expect(brandsApi.getBrands).toHaveBeenCalledWith(
          expect.objectContaining({ search: 'Ferrari' }),
        );
      },
      { timeout: 1000 },
    );
  });

  it('triggers quick publish toggle mutation', async () => {
    vi.mocked(brandsApi.getBrands).mockResolvedValue({
      items: mockBrands,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });
    vi.mocked(brandsApi.publishBrand).mockResolvedValueOnce({
      ...mockBrands[0],
      isPublished: false,
    });

    renderBrandsPage();

    await waitFor(() => {
      expect(screen.getByText('Ferrari')).toBeInTheDocument();
    });

    // Unpublish button for published Ferrari
    const unpublishBtn = screen.getByTitle('Unpublish');
    fireEvent.click(unpublishBtn);

    await waitFor(() => {
      expect(brandsApi.publishBrand).toHaveBeenCalledWith('b-1', false);
    });
  });

  it('opens add brand modal when Add Brand button is clicked', async () => {
    vi.mocked(brandsApi.getBrands).mockResolvedValue({
      items: mockBrands,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    renderBrandsPage();

    const addBtn = screen.getByText('Add Brand');
    fireEvent.click(addBtn);

    await waitFor(() => {
      expect(screen.getAllByText('Add Brand').length).toBeGreaterThan(1);
    });
  });

  it('renders empty state when no brands are returned', async () => {
    vi.mocked(brandsApi.getBrands).mockResolvedValueOnce({
      items: [],
      meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
    });

    renderBrandsPage();

    await waitFor(() => {
      expect(
        screen.getByText('No manufacturers found matching your search.'),
      ).toBeInTheDocument();
    });
  });

  it('renders error state with retry button on query failure', async () => {
    vi.mocked(brandsApi.getBrands).mockRejectedValueOnce(
      new Error('Network error'),
    );

    renderBrandsPage();

    await waitFor(() => {
      expect(
        screen.getByText('Failed to load manufacturers'),
      ).toBeInTheDocument();
      expect(screen.getByText('Retry Connection')).toBeInTheDocument();
    });
  });
});
