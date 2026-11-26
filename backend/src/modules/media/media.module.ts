import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LocalStorageService } from './storage/local-storage.service';
import { MediaDeliveryController } from './media-delivery.controller';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('jwt.accessSecret'),
      }),
    }),
  ],
  controllers: [MediaDeliveryController],
  providers: [
    LocalStorageService,
    {
      provide: 'STORAGE_SERVICE',
      useExisting: LocalStorageService,
    },
  ],
  exports: [LocalStorageService, 'STORAGE_SERVICE'],
})
export class MediaModule {}
