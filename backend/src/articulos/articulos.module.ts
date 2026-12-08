import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { ArticulosAdminController } from './articulos-admin.controller.js';
import { ArticulosController } from './articulos.controller.js';
import { ArticulosService } from './articulos.service.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [
    ArticulosController,
    ArticulosAdminController,
  ],
  providers: [
    ArticulosService,
    AdminGuard,
  ],
})
export class ArticulosModule {}