import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { EstadisticasController } from './estadisticas.controller.js';
import { EstadisticasService } from './estadisticas.service.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
  ],
  controllers: [
    EstadisticasController,
  ],
  providers: [
    EstadisticasService,
    AdminGuard,
  ],
})
export class EstadisticasModule {}