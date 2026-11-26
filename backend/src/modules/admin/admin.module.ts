import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminVehiclesController } from './vehicles/admin-vehicles.controller';
import { AdminVehiclesService } from './vehicles/admin-vehicles.service';
import { AdminBrandsController } from './brands/admin-brands.controller';
import { AdminBrandsService } from './brands/admin-brands.service';
import { AdminVehicleImagesController } from './vehicles/media/admin-vehicle-images.controller';
import { AdminVehicleImagesService } from './vehicles/media/admin-vehicle-images.service';
import { AdminInquiriesController } from './inquiries/admin-inquiries.controller';
import { AdminInquiriesService } from './inquiries/admin-inquiries.service';
import { AdminAppointmentsController } from './appointments/admin-appointments.controller';
import { AdminAppointmentsService } from './appointments/admin-appointments.service';
import { AdminDashboardController } from './dashboard/admin-dashboard.controller';
import { AdminDashboardService } from './dashboard/admin-dashboard.service';
import { AuthModule } from '../auth/auth.module';
import { MediaModule } from '../media/media.module';

@Module({
  imports: [AuthModule, MediaModule],
  controllers: [
    AdminController,
    AdminVehiclesController,
    AdminBrandsController,
    AdminVehicleImagesController,
    AdminInquiriesController,
    AdminAppointmentsController,
    AdminDashboardController,
  ],
  providers: [
    AdminVehiclesService,
    AdminBrandsService,
    AdminVehicleImagesService,
    AdminInquiriesService,
    AdminAppointmentsService,
    AdminDashboardService,
  ],
  exports: [
    AdminVehiclesService,
    AdminBrandsService,
    AdminVehicleImagesService,
    AdminInquiriesService,
    AdminAppointmentsService,
    AdminDashboardService,
  ],
})
export class AdminModule {}
