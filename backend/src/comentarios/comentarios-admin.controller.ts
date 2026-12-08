import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard.js';
import { EstadoComentario } from '../generated/prisma/client.js';
import { ComentariosService } from './comentarios.service.js';
import { ModerarComentarioDto } from './dto/moderar-comentario.dto.js';

@Controller('admin/comentarios')
@UseGuards(AdminGuard)
export class ComentariosAdminController {
  constructor(
    private readonly comentariosService: ComentariosService,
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

    let estado: EstadoComentario | undefined;

    if (valorEstado !== undefined) {
      if (valorEstado === 'VISIBLE') {
        estado = EstadoComentario.VISIBLE;
      } else if (valorEstado === 'OCULTO') {
        estado = EstadoComentario.OCULTO;
      } else {
        throw new BadRequestException(
          'El estado debe ser VISIBLE u OCULTO.',
        );
      }
    }

    return this.comentariosService.listarParaAdministracion(
      pagina,
      estado,
    );
  }

  @Patch(':comentarioId/estado')
  @Header('Cache-Control', 'no-store')
  cambiarEstado(
    @Param('comentarioId', new ParseUUIDPipe({ version: '4' }))
    comentarioId: string,
    @Body() datos: ModerarComentarioDto,
  ) {
    return this.comentariosService.cambiarEstado(
      comentarioId,
      datos.estado,
    );
  }
}