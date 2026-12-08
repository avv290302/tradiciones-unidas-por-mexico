import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ArticulosModule } from './articulos/articulos.module.js';
import { ComentariosModule } from './comentarios/comentarios.module.js';
import { EstadisticasModule } from './estadisticas/estadisticas.module.js';
import { CuentaModule } from './cuenta/cuenta.module.js';

@Module({
  imports: [PrismaModule, AuthModule, ArticulosModule, ComentariosModule,EstadisticasModule, CuentaModule],
  controllers: [AppController],
  providers: [AppService],
  
})
export class AppModule {}