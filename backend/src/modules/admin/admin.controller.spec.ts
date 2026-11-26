import { Test, TestingModule } from '@nestjs/testing';
import { AdminController } from './admin.controller';
import { AuthService } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OwnerGuard } from '../auth/guards/owner.guard';

describe('AdminController', () => {
  let controller: AdminController;
  let authService: AuthService;

  const mockOwnerUser = {
    id: 'owner-uuid-1',
    email: 'owner@ztrmotors.com',
    name: 'Showroom Owner',
    role: 'OWNER',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            getCurrentUser: jest.fn().mockResolvedValue(mockOwnerUser),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(OwnerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AdminController>(AdminController);
    authService = module.get<AuthService>(AuthService);
  });

  describe('getProfile', () => {
    it('should return owner profile from auth service', async () => {
      const user = {
        id: 'owner-uuid-1',
        email: 'owner@ztrmotors.com',
        name: 'Showroom Owner',
        role: 'OWNER',
      };
      const result = await controller.getProfile(user);

      expect(authService.getCurrentUser).toHaveBeenCalledWith('owner-uuid-1');
      expect(result).toEqual(mockOwnerUser);
    });
  });

  describe('getStatus', () => {
    it('should return admin namespace status with authenticated user metadata', async () => {
      const user = {
        id: 'owner-uuid-1',
        email: 'owner@ztrmotors.com',
        name: 'Showroom Owner',
        role: 'OWNER',
      };
      const result = await controller.getStatus(user);

      expect(result.adminNamespace).toBe('active');
      expect(result.authenticatedAs).toBe('owner@ztrmotors.com');
      expect(result.role).toBe('OWNER');
      expect(result.timestamp).toBeDefined();
    });
  });
});
