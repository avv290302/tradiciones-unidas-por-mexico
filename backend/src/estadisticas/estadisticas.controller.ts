import {
  Controller,
  Get,
  Header,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard.js';
import { EstadisticasService } from './estadisticas.service.js';

@Controller('admin/estadisticas')
@UseGuards(AdminGuard)
export class EstadisticasController {
  constructor(
    private readonly estadisticasService: EstadisticasService,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  obtenerResumen() {
    return this.estadisticasService.obtenerResumen();
  }
}