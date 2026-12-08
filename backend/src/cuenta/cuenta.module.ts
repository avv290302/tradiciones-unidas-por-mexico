import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CuentaController } from './cuenta.controller.js';
import { CuentaService } from './cuenta.service.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
  ],
  controllers: [
    CuentaController,
  ],
  providers: [
    CuentaService,
  ],
})
export class CuentaModule {}