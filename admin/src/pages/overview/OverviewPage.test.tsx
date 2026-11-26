import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { I18nProvider } from '../../i18n/I18nContext';
import { OverviewPage } from './OverviewPage';
import * as dashboardApi from '../../api/dashboard';
import { DashboardOverviewResponse } from '../../types';

vi.mock('../../api/dashboard', () => ({
  getDashboardOverview: vi.fn(),
}));

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const mockOverviewData: DashboardOverviewResponse = {
  kpis: {
    totalVehicles: 24,
    publishedVehicles: 18,
    draftVehicles: 6,
    totalBrands: 8,
    publishedBrands: 7,
    pendingInquiries: 5,
    requestedAppointments: 3,
    confirmedAppointments: 4,
    upcomingAppointments: 7,
    todayAppointments: 2,
  },
  upcomingAppointments: [
    {
      id: 'appt-1',
      customerName: 'Sultan Al-Otaibi',
      type: 'TEST_DRIVE',
      appointmentDate: '2026-11-26T10:00:00.000Z',
      timeSlot: '10:00 AM - 11:30 AM',
      status: 'CONFIRMED',
      vehicle: {
        id: 'veh-1',
        model: '911 GT3 RS',
        year: 2024,
        brandName: 'Porsche',
      },
    },
    {
      id: 'appt-2',
      customerName: 'Amina Mansoori',
      type: 'SHOWROOM_CONSULTATION',
      appointmentDate: '2026-11-27T14:00:00.000Z',
      timeSlot: '02:00 PM - 03:00 PM',
      status: 'REQUESTED',
      vehicle: null, // General consultation
    },
  ],
  recentInquiries: [
    {
      id: 'inq-1',
      customerName: 'Fatima Al-Zahra',
      email: 'fatima@example.com',
      phone: '+971501112233',
      status: 'PENDING',
      createdAt: '2026-11-25T14:00:00.000Z',
      vehicle: {
        id: 'veh-2',
        model: 'Revuelto',
        year: 2024,
        brandName: 'Lamborghini',
      },
    },
    {
      id: 'inq-2',
      customerName: 'Rashid Al-Nuaimi',
      email: 'rashid@example.com',
      phone: '+971552223344',
      status: 'CONTACTED',
      createdAt: '2026-11-25T11:00:00.000Z',
      vehicle: null, // General inquiry
    },
  ],
  inventorySnapshot: {
    publishedVehicles: 18,
    draftVehicles: 6,
    brandsDistribution: [
      { id: 'b-1', name: 'Porsche', vehicleCount: 9 },
      { id: 'b-2', name: 'Ferrari', vehicleCount: 6 },
      { id: 'b-3', name: 'Lamborghini', vehicleCount: 5 },
    ],
    recentVehicles: [
      {
        id: 'veh-1',
        model: '911 GT3 RS',
        year: 2024,
        price: '315000',
        currency: 'USD',
        status: 'AVAILABLE',
        isPublished: true,
        brandName: 'Porsche',
        primaryImageUrl: '/uploads/vehicles/gt3.webp',
      },
      {
        id: 'veh-3',
        model: 'SF90 Stradale',
        year: 2023,
        price: '520000',
        currency: 'USD',
        status: 'AVAILABLE',
        isPublished: false,
        brandName: 'Ferrari',
        primaryImageUrl: null,
      },
    ],
  },
};

const renderOverviewPage = (initialLocale: 'en' | 'ar' = 'en') => {
  localStorage.setItem('ztr_admin_locale', initialLocale);
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <I18nProvider>
          <OverviewPage />
        </I18nProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

describe('OverviewPage Component', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    localStorage.clear();
    localStorage.setItem('ztr_admin_locale', 'en');
    vi.mocked(dashboardApi.getDashboardOverview).mockReset();
    mockNavigate.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders all 8 primary KPI summary cards with actual backend numbers', async () => {
    vi.mocked(dashboardApi.getDashboardOverview).mockResolvedValue(mockOverviewData);

    renderOverviewPage();

    await waitFor(() => {
      expect(screen.getByText('24')).toBeInTheDocument(); // totalVehicles
    });

    // Check KPIs
    expect(screen.getAllByText('18').length).toBeGreaterThanOrEqual(1); // publishedVehicles
    expect(screen.getAllByText('6').length).toBeGreaterThanOrEqual(1); // draftVehicles
    expect(screen.getByText('8')).toBeInTheDocument(); // totalBrands
    expect(screen.getAllByText('5').length).toBeGreaterThanOrEqual(1); // pendingInquiries
    expect(screen.getByText('3')).toBeInTheDocument(); // requestedAppointments
    expect(screen.getByText('4')).toBeInTheDocument(); // confirmedAppointments
    expect(screen.getByText('2')).toBeInTheDocument(); // todayAppointments
  });

  it('clearly distinguishes zero values from loading state', async () => {
    vi.mocked(dashboardApi.getDashboardOverview).mockResolvedValue({
      kpis: {
        totalVehicles: 0,
        publishedVehicles: 0,
        draftVehicles: 0,
        totalBrands: 0,
        publishedBrands: 0,
        pendingInquiries: 0,
        requestedAppointments: 0,
        confirmedAppointments: 0,
        upcomingAppointments: 0,
        todayAppointments: 0,
      },
      upcomingAppointments: [],
      recentInquiries: [],
      inventorySnapshot: {
        publishedVehicles: 0,
        draftVehicles: 0,
        brandsDistribution: [],
        recentVehicles: [],
      },
    });

    renderOverviewPage();

    await waitFor(() => {
      const zeros = screen.getAllByText('0');
      expect(zeros.length).toBeGreaterThanOrEqual(5);
    });
  });

  it('renders upcoming appointments with customer name, type badge, vehicle/general, and UTC date', async () => {
    vi.mocked(dashboardApi.getDashboardOverview).mockResolvedValue(mockOverviewData);

    renderOverviewPage();

    await waitFor(() => {
      expect(screen.getByText('Sultan Al-Otaibi')).toBeInTheDocument();
      expect(screen.getByText('Amina Mansoori')).toBeInTheDocument();
    });

    // Type badges
    expect(screen.getByText('VIP Test Drive')).toBeInTheDocument();
    expect(screen.getByText('Showroom Consultation')).toBeInTheDocument();

    // Vehicles
    expect(screen.getByText('Porsche 911 GT3 RS (2024)')).toBeInTheDocument();
    expect(screen.getAllByText('General Showroom Inquiry').length).toBeGreaterThanOrEqual(1);

    // Time slot
    expect(screen.getByText('10:00 AM - 11:30 AM')).toBeInTheDocument();
    expect(screen.getByText('02:00 PM - 03:00 PM')).toBeInTheDocument();

    // Status badges
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
    expect(screen.getByText('Requested')).toBeInTheDocument();
  });

  it('renders recent inquiries with customer name, contact details, vehicle, and status', async () => {
    vi.mocked(dashboardApi.getDashboardOverview).mockResolvedValue(mockOverviewData);

    renderOverviewPage();

    await waitFor(() => {
      expect(screen.getByText('Fatima Al-Zahra')).toBeInTheDocument();
      expect(screen.getByText('Rashid Al-Nuaimi')).toBeInTheDocument();
    });

    expect(screen.getByText('fatima@example.com')).toBeInTheDocument();
    expect(screen.getByText('+971501112233')).toBeInTheDocument();
    expect(screen.getByText('Lamborghini Revuelto')).toBeInTheDocument();

    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Contacted')).toBeInTheDocument();
  });

  it('renders inventory snapshot with publication distribution, brand chips, and recent models', async () => {
    vi.mocked(dashboardApi.getDashboardOverview).mockResolvedValue(mockOverviewData);

    renderOverviewPage();

    await waitFor(() => {
      expect(screen.getByText('Porsche')).toBeInTheDocument();
    });

    // Brand distribution
    expect(screen.getByText('Porsche')).toBeInTheDocument();
    expect(screen.getByText('9')).toBeInTheDocument();
    expect(screen.getByText('Ferrari')).toBeInTheDocument();
    expect(screen.getAllByText('6').length).toBeGreaterThanOrEqual(1);

    // Recent vehicles
    expect(screen.getByText('Porsche 911 GT3 RS')).toBeInTheDocument();
    expect(screen.getByText('Ferrari SF90 Stradale')).toBeInTheDocument();
    expect(screen.getAllByText('Published').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Draft / Unpublished').length).toBeGreaterThanOrEqual(1);
  });

  it('renders empty states gracefully when appointments, inquiries, and inventory are empty', async () => {
    vi.mocked(dashboardApi.getDashboardOverview).mockResolvedValue({
      kpis: {
        totalVehicles: 0,
        publishedVehicles: 0,
        draftVehicles: 0,
        totalBrands: 0,
        publishedBrands: 0,
        pendingInquiries: 0,
        requestedAppointments: 0,
        confirmedAppointments: 0,
        upcomingAppointments: 0,
        todayAppointments: 0,
      },
      upcomingAppointments: [],
      recentInquiries: [],
      inventorySnapshot: {
        publishedVehicles: 0,
        draftVehicles: 0,
        brandsDistribution: [],
        recentVehicles: [],
      },
    });

    renderOverviewPage();

    await waitFor(() => {
      expect(
        screen.getByText('No upcoming appointments scheduled.'),
      ).toBeInTheDocument();
      expect(
        screen.getByText('No recent customer inquiries received.'),
      ).toBeInTheDocument();
    });
  });

  it('renders error state with retry button on query failure', async () => {
    vi.mocked(dashboardApi.getDashboardOverview).mockRejectedValueOnce(
      new Error('Failed to load overview data'),
    );

    renderOverviewPage();

    await waitFor(() => {
      expect(screen.getByText('Failed to load overview data')).toBeInTheDocument();
      expect(screen.getByText('Retry')).toBeInTheDocument();
    });

    // Clicking retry triggers a refetch
    vi.mocked(dashboardApi.getDashboardOverview).mockResolvedValueOnce(mockOverviewData);
    fireEvent.click(screen.getByText('Retry'));

    await waitFor(() => {
      expect(dashboardApi.getDashboardOverview).toHaveBeenCalledTimes(2);
    });
  });

  it('triggers quick actions navigation to vehicles, brands, inquiries, and appointments', async () => {
    vi.mocked(dashboardApi.getDashboardOverview).mockResolvedValue(mockOverviewData);

    renderOverviewPage();

    await waitFor(() => {
      expect(screen.getByText('Quick Operations')).toBeInTheDocument();
    });

    // Click Add New Vehicle
    fireEvent.click(screen.getByText('Add New Vehicle'));
    expect(mockNavigate).toHaveBeenCalledWith('/vehicles');

    // Click Add New Brand
    fireEvent.click(screen.getByText('Add New Brand'));
    expect(mockNavigate).toHaveBeenCalledWith('/brands');

    // Click Review Inquiries
    fireEvent.click(screen.getByText('Review Inquiries'));
    expect(mockNavigate).toHaveBeenCalledWith('/inquiries');

    // Click View Appointments
    fireEvent.click(screen.getByText('View Appointments'));
    expect(mockNavigate).toHaveBeenCalledWith('/appointments');
  });

  it('renders bilingual content in Arabic RTL properly', async () => {
    vi.mocked(dashboardApi.getDashboardOverview).mockResolvedValue(mockOverviewData);

    renderOverviewPage('ar');

    await waitFor(() => {
      expect(screen.getByText('نظرة عامة تنفيذية')).toBeInTheDocument();
      expect(screen.getByText('إجمالي المركبات')).toBeInTheDocument();
      expect(screen.getByText('إجراءات سريعة')).toBeInTheDocument();
      expect(screen.getByText('عرض جميع المواعيد')).toBeInTheDocument();
      expect(screen.getByText('عرض جميع الاستفسارات')).toBeInTheDocument();
      expect(screen.getByText('نظرة عامة على المخزون')).toBeInTheDocument();
    });
  });
});
