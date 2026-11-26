import { Test, TestingModule } from '@nestjs/testing';
import { AdminDashboardController } from './admin-dashboard.controller';
import { AdminDashboardService } from './admin-dashboard.service';
import { DashboardOverviewResponseDto } from './dto/dashboard-overview.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../../auth/guards/owner.guard';

describe('AdminDashboardController', () => {
  let controller: AdminDashboardController;
  let service: jest.Mocked<AdminDashboardService>;

  const mockOverviewResponse: DashboardOverviewResponseDto = {
    kpis: {
      totalVehicles: 10,
      publishedVehicles: 8,
      draftVehicles: 2,
      totalBrands: 5,
      publishedBrands: 5,
      pendingInquiries: 3,
      requestedAppointments: 2,
      confirmedAppointments: 4,
      upcomingAppointments: 6,
      todayAppointments: 1,
    },
    upcomingAppointments: [],
    recentInquiries: [],
    inventorySnapshot: {
      publishedVehicles: 8,
      draftVehicles: 2,
      brandsDistribution: [],
      recentVehicles: [],
    },
  };

  beforeEach(async () => {
    const mockService = {
      getOverview: jest.fn().mockResolvedValue(mockOverviewResponse),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminDashboardController],
      providers: [
        {
          provide: AdminDashboardService,
          useValue: mockService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(OwnerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AdminDashboardController>(AdminDashboardController);
    service = module.get(AdminDashboardService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getOverview', () => {
    it('returns the aggregated dashboard overview from the service', async () => {
      const result = await controller.getOverview();

      expect(service.getOverview).toHaveBeenCalled();
      expect(result).toEqual(mockOverviewResponse);
    });
  });

  describe('Security and Guard metadata', () => {
    it('has JwtAuthGuard and OwnerGuard applied', () => {
      const guards = Reflect.getMetadata('__guards__', AdminDashboardController);
      expect(guards).toBeDefined();
      expect(guards).toContain(JwtAuthGuard);
      expect(guards).toContain(OwnerGuard);
    });
  });
});
