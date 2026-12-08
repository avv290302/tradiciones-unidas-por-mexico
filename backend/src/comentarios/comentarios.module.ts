import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { SesionGuard } from '../auth/sesion.guard.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { ComentariosAdminController } from './comentarios-admin.controller.js';
import { ComentariosController } from './comentarios.controller.js';
import { ComentariosService } from './comentarios.service.js';
import { CorreoVerificadoGuard } from '../auth/correo-verificado.guard.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [
    ComentariosController,
    ComentariosAdminController,
  ],
  providers: [
  ComentariosService,
  SesionGuard,
  CorreoVerificadoGuard,
  AdminGuard,
],
})
export class ComentariosModule {}