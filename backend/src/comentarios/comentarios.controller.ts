import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { SesionGuard } from '../auth/sesion.guard.js';
import type { SolicitudConSesion } from '../auth/sesion.guard.js';
import { ComentariosService } from './comentarios.service.js';
import { CrearComentarioDto } from './dto/crear-comentario.dto.js';
import { CorreoVerificadoGuard } from '../auth/correo-verificado.guard.js';

@Controller('articulos/:articuloId/comentarios')
export class ComentariosController {
  constructor(
    private readonly comentariosService: ComentariosService,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  listar(
    @Param('articuloId', new ParseUUIDPipe({ version: '4' }))
    articuloId: string,
    @Query('pagina') valor?: string,
  ) {
    const pagina = valor === undefined ? 1 : Number(valor);

    if (
      !Number.isInteger(pagina) ||
      pagina < 1 ||
      pagina > 10000
    ) {
      throw new BadRequestException(
        'La página debe ser un entero entre 1 y 10000.',
      );
    }

    return this.comentariosService.listar(articuloId, pagina);
  }

 @Post()
@UseGuards(SesionGuard, CorreoVerificadoGuard)
  @Header('Cache-Control', 'no-store')
  crear(
    @Param('articuloId', new ParseUUIDPipe({ version: '4' }))
    articuloId: string,
    @Body() datos: CrearComentarioDto,
    @Req() request: SolicitudConSesion,
  ) {
    const usuario = request.usuarioAutenticado;

    if (!usuario) {
      throw new UnauthorizedException('Debes iniciar sesión.');
    }

    return this.comentariosService.crear(
      articuloId,
      usuario.id,
      datos,
    );
  }
}