import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import type { EstadoComentario } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CrearComentarioDto } from './dto/crear-comentario.dto.js';

@Injectable()
export class ComentariosService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(articuloId: string, pagina: number) {
    const limite = 20;

    const articulo = await this.prisma.articulo.findFirst({
      where: {
        id: articuloId,
        estado: 'PUBLICADO',
      },
      select: { id: true },
    });

    if (!articulo) {
      throw new NotFoundException('Artículo no encontrado.');
    }

    const where = {
      articuloId,
      estado: 'VISIBLE' as const,
      articulo: {
        estado: 'PUBLICADO' as const,
      },
    };

    const [comentarios, total] = await this.prisma.$transaction([
      this.prisma.comentario.findMany({
        where,
        orderBy: [
          { creadoEn: 'desc' },
          { id: 'desc' },
        ],
        skip: (pagina - 1) * limite,
        take: limite,
        select: {
          id: true,
          contenido: true,
          creadoEn: true,
          usuario: {
            select: {
              nombre: true,
            },
          },
        },
      }),
      this.prisma.comentario.count({ where }),
    ]);

    return {
      comentarios,
      pagina,
      limite,
      total,
      totalPaginas: Math.ceil(total / limite),
    };
  }

  async crear(
    articuloId: string,
    usuarioId: string,
    datos: CrearComentarioDto,
  ) {
    const articulo = await this.prisma.articulo.findFirst({
      where: {
        id: articuloId,
        estado: 'PUBLICADO',
      },
      select: { id: true },
    });

    if (!articulo) {
      throw new NotFoundException('Artículo no encontrado.');
    }

    const comentario = await this.prisma.comentario.create({
      data: {
        contenido: datos.contenido,
        articuloId,
        usuarioId,
        estado: 'VISIBLE',
      },
      select: {
        id: true,
        contenido: true,
        creadoEn: true,
        usuario: {
          select: {
            nombre: true,
          },
        },
      },
    });

    return {
      mensaje: 'Comentario publicado correctamente.',
      comentario,
    };
  }

  async listarParaAdministracion(
    pagina: number,
    estado?: EstadoComentario,
  ) {
    const limite = 20;

    const where: Prisma.ComentarioWhereInput =
      estado === undefined ? {} : { estado };

    const [comentarios, total] = await this.prisma.$transaction([
      this.prisma.comentario.findMany({
        where,
        orderBy: [
          { creadoEn: 'desc' },
          { id: 'desc' },
        ],
        skip: (pagina - 1) * limite,
        take: limite,
        select: {
          id: true,
          contenido: true,
          estado: true,
          creadoEn: true,
          actualizadoEn: true,
          usuario: {
            select: {
              nombre: true,
            },
          },
          articulo: {
            select: {
              id: true,
              titulo: true,
              slug: true,
              estado: true,
            },
          },
        },
      }),
      this.prisma.comentario.count({ where }),
    ]);

    return {
      comentarios,
      pagina,
      limite,
      total,
      totalPaginas: Math.ceil(total / limite),
    };
  }

  async cambiarEstado(
    comentarioId: string,
    estado: EstadoComentario,
  ) {
    try {
      const comentario = await this.prisma.comentario.update({
        where: {
          id: comentarioId,
        },
        data: {
          estado,
        },
        select: {
          id: true,
          contenido: true,
          estado: true,
          actualizadoEn: true,
        },
      });

      return {
        mensaje:
          estado === 'OCULTO'
            ? 'Comentario ocultado correctamente.'
            : 'Comentario marcado como visible. Se mostrará si el artículo está publicado.',
        comentario,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Comentario no encontrado.');
      }

      throw error;
    }
  }
}