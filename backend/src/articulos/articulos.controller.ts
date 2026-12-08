import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { CategoriaArticulo } from '../generated/prisma/client.js';
import { AdminGuard } from '../auth/admin.guard.js';
import type { SolicitudAdmin } from '../auth/admin.guard.js';
import { ArticulosService } from './articulos.service.js';
import { CrearArticuloDto } from './dto/crear-articulo.dto.js';

@Controller('articulos')
export class ArticulosController {
  constructor(
    private readonly articulosService: ArticulosService,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  listarPublicados(
    @Query('pagina') valor?: string,
    @Query('categoria') valorCategoria?: string,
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

    let categoria: CategoriaArticulo | undefined;

    if (valorCategoria !== undefined) {
      const categoriaValida = Object.values(CategoriaArticulo).find(
        (opcion) => opcion === valorCategoria,
      );

      if (!categoriaValida) {
        throw new BadRequestException(
          'La categoría seleccionada no es válida.',
        );
      }

      categoria = categoriaValida;
    }

    return this.articulosService.listarPublicados(
      pagina,
      categoria,
    );
  }

  @Get(':slug')
  obtenerPublicado(@Param('slug') slug: string) {
    return this.articulosService.obtenerPublicado(slug);
  }

  @Post()
  @UseGuards(AdminGuard)
  @Header('Cache-Control', 'no-store')
  crear(
    @Body() datos: CrearArticuloDto,
    @Req() request: SolicitudAdmin,
  ) {
    const usuario = request.usuarioAutenticado;

    if (!usuario) {
      throw new UnauthorizedException('Debes iniciar sesión.');
    }

    return this.articulosService.crear(datos, usuario.id);
  }
}