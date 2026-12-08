import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard.js';
import { EstadoArticulo } from '../generated/prisma/client.js';
import { ArticulosService } from './articulos.service.js';
import { EditarArticuloDto } from './dto/editar-articulo.dto.js';

@Controller('admin/articulos')
@UseGuards(AdminGuard)
export class ArticulosAdminController {
  constructor(
    private readonly articulosService: ArticulosService,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  listar(
    @Query('pagina') valorPagina?: string,
    @Query('estado') valorEstado?: string,
  ) {
    const pagina =
      valorPagina === undefined ? 1 : Number(valorPagina);

    if (
      !Number.isInteger(pagina) ||
      pagina < 1 ||
      pagina > 10000
    ) {
      throw new BadRequestException(
        'La página debe ser un entero entre 1 y 10000.',
      );
    }

    let estado: EstadoArticulo | undefined;

    if (valorEstado !== undefined) {
      switch (valorEstado) {
        case 'BORRADOR':
          estado = EstadoArticulo.BORRADOR;
          break;
        case 'PUBLICADO':
          estado = EstadoArticulo.PUBLICADO;
          break;
        case 'ARCHIVADO':
          estado = EstadoArticulo.ARCHIVADO;
          break;
        default:
          throw new BadRequestException(
            'El estado debe ser BORRADOR, PUBLICADO o ARCHIVADO.',
          );
      }
    }

    return this.articulosService.listarParaAdministracion(
      pagina,
      estado,
    );
  }

  @Get(':articuloId')
  @Header('Cache-Control', 'no-store')
  obtener(
    @Param('articuloId', new ParseUUIDPipe({ version: '4' }))
    articuloId: string,
  ) {
    return this.articulosService.obtenerParaAdministracion(
      articuloId,
    );
  }

  @Put(':articuloId')
  @Header('Cache-Control', 'no-store')
  editar(
    @Param('articuloId', new ParseUUIDPipe({ version: '4' }))
    articuloId: string,
    @Body() datos: EditarArticuloDto,
  ) {
    return this.articulosService.editar(articuloId, datos);
  }
}