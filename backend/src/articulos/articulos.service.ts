import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma } from '../generated/prisma/client.js';
import type {
  CategoriaArticulo,
  EstadoArticulo,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CrearArticuloDto } from './dto/crear-articulo.dto.js';
import { EditarArticuloDto } from './dto/editar-articulo.dto.js';

const seleccionAdministrativa = {
  id: true,
  titulo: true,
  slug: true,
  resumen: true,
  contenido: true,
  categoria: true,
  estado: true,
  imagenUrl: true,
  videoUrl: true,
  creadoEn: true,
  actualizadoEn: true,
  publicadoEn: true,
  autor: {
    select: {
      id: true,
      nombre: true,
    },
  },
} satisfies Prisma.ArticuloSelect;

@Injectable()
export class ArticulosService {
  constructor(private readonly prisma: PrismaService) {}

  async listarPublicados(
    pagina: number,
    categoria?: CategoriaArticulo,
  ) {
    const limite = 12;

    const where: Prisma.ArticuloWhereInput = {
      estado: 'PUBLICADO',
      ...(categoria !== undefined ? { categoria } : {}),
    };

    const [articulos, total] = await this.prisma.$transaction([
      this.prisma.articulo.findMany({
        where,
        orderBy: [
          { publicadoEn: 'desc' },
          { id: 'desc' },
        ],
        skip: (pagina - 1) * limite,
        take: limite,
        select: {
          id: true,
          titulo: true,
          slug: true,
          resumen: true,
          categoria: true,
          imagenUrl: true,
          videoUrl: true,
          publicadoEn: true,
        },
      }),
      this.prisma.articulo.count({ where }),
    ]);

    return {
      articulos,
      pagina,
      limite,
      total,
      totalPaginas: Math.ceil(total / limite),
    };
  }

  async obtenerPublicado(slug: string) {
    const articulo = await this.prisma.articulo.findFirst({
      where: {
        slug,
        estado: 'PUBLICADO',
      },
      select: {
        id: true,
        titulo: true,
        slug: true,
        resumen: true,
        contenido: true,
        categoria: true,
        imagenUrl: true,
        videoUrl: true,
        publicadoEn: true,
        actualizadoEn: true,
      },
    });

    if (!articulo) {
      throw new NotFoundException('Artículo no encontrado.');
    }

    return { articulo };
  }

  async crear(datos: CrearArticuloDto, autorId: string) {
    const baseSlug = datos.titulo
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 150);

    const slug = `${baseSlug || 'articulo'}-${randomUUID()}`;

    const articulo = await this.prisma.articulo.create({
      data: {
        titulo: datos.titulo,
        slug,
        resumen: datos.resumen,
        contenido: datos.contenido,
        categoria: datos.categoria,
        estado: datos.estado,
        imagenUrl: datos.imagenUrl,
        videoUrl: datos.videoUrl ?? null,
        autorId,
        publicadoEn:
          datos.estado === 'PUBLICADO' ? new Date() : null,
      },
      select: {
        id: true,
        titulo: true,
        slug: true,
        estado: true,
        categoria: true,
        videoUrl: true,
        creadoEn: true,
        publicadoEn: true,
      },
    });

    return {
      mensaje:
        articulo.estado === 'PUBLICADO'
          ? 'Artículo publicado correctamente.'
          : 'Borrador guardado correctamente.',
      articulo,
    };
  }

  async listarParaAdministracion(
    pagina: number,
    estado?: EstadoArticulo,
  ) {
    const limite = 12;

    const where: Prisma.ArticuloWhereInput =
      estado === undefined ? {} : { estado };

    const [articulos, total] = await this.prisma.$transaction([
      this.prisma.articulo.findMany({
        where,
        orderBy: [
          { actualizadoEn: 'desc' },
          { id: 'desc' },
        ],
        skip: (pagina - 1) * limite,
        take: limite,
        select: {
          id: true,
          titulo: true,
          slug: true,
          resumen: true,
          categoria: true,
          estado: true,
          imagenUrl: true,
          videoUrl: true,
          creadoEn: true,
          actualizadoEn: true,
          publicadoEn: true,
          autor: {
            select: {
              nombre: true,
            },
          },
        },
      }),
      this.prisma.articulo.count({ where }),
    ]);

    return {
      articulos,
      pagina,
      limite,
      total,
      totalPaginas: Math.ceil(total / limite),
    };
  }

  async obtenerParaAdministracion(articuloId: string) {
    const articulo = await this.prisma.articulo.findUnique({
      where: {
        id: articuloId,
      },
      select: seleccionAdministrativa,
    });

    if (!articulo) {
      throw new NotFoundException('Artículo no encontrado.');
    }

    return { articulo };
  }

  async editar(
    articuloId: string,
    datos: EditarArticuloDto,
  ) {
    try {
      const articulo = await this.prisma.$transaction(async (tx) => {
        await tx.articulo.update({
          where: {
            id: articuloId,
          },
          data: {
            titulo: datos.titulo,
            resumen: datos.resumen,
            contenido: datos.contenido,
            categoria: datos.categoria,
            estado: datos.estado,
            imagenUrl: datos.imagenUrl,

            // Si no se envía videoUrl, conservamos el valor actual.
            ...(datos.videoUrl !== undefined
              ? { videoUrl: datos.videoUrl }
              : {}),
          },
          select: {
            id: true,
          },
        });

        // Conservamos la fecha de la primera publicación.
        await tx.articulo.updateMany({
          where: {
            id: articuloId,
            estado: 'PUBLICADO',
            publicadoEn: null,
          },
          data: {
            publicadoEn: new Date(),
          },
        });

        return tx.articulo.findUniqueOrThrow({
          where: {
            id: articuloId,
          },
          select: seleccionAdministrativa,
        });
      });

      const mensajes = {
        BORRADOR:
          'Cambios guardados. El artículo está en borrador.',
        PUBLICADO:
          'Cambios guardados. El artículo está publicado.',
        ARCHIVADO:
          'Artículo archivado. Ya no aparece en la consulta pública.',
      };

      return {
        mensaje: mensajes[articulo.estado],
        articulo,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Artículo no encontrado.');
      }

      throw error;
    }
  }
}