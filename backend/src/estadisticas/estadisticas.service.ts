import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { VERSION_AVISO_PRIVACIDAD } from '../auth/privacidad.constants.js';

const EDADES = [
  { clave: 'DE_18_A_24', etiqueta: '18 a 24 años' },
  { clave: 'DE_25_A_34', etiqueta: '25 a 34 años' },
  { clave: 'DE_35_A_44', etiqueta: '35 a 44 años' },
  { clave: 'DE_45_A_54', etiqueta: '45 a 54 años' },
  { clave: 'DE_55_A_64', etiqueta: '55 a 64 años' },
  { clave: 'DE_65_O_MAS', etiqueta: '65 años o más' },
  { clave: 'SIN_RESPONDER', etiqueta: 'Sin responder' },
];

const SEXOS = [
  { clave: 'HOMBRE', etiqueta: 'Hombre' },
  { clave: 'MUJER', etiqueta: 'Mujer' },
  { clave: 'SIN_RESPONDER', etiqueta: 'Sin responder' },
];

const TRADICIONES = [
  { clave: 'GALLICULTURA', etiqueta: 'Gallicultura' },
  { clave: 'TAUROMAQUIA', etiqueta: 'Tauromaquia' },
  { clave: 'CHARRERIA', etiqueta: 'Charrería' },
  {
    clave: 'CARRERAS_DE_CABALLOS',
    etiqueta: 'Carreras de caballos',
  },
  { clave: 'SIN_RESPONDER', etiqueta: 'Sin responder' },
];

const CATEGORIAS = [
  { clave: 'GENERAL', etiqueta: 'General' },
  ...TRADICIONES.filter(
    (tradicion) => tradicion.clave !== 'SIN_RESPONDER',
  ),
];

const ESTADOS_ARTICULO = [
  { clave: 'PUBLICADO', etiqueta: 'Publicados' },
  { clave: 'BORRADOR', etiqueta: 'Borradores' },
  { clave: 'ARCHIVADO', etiqueta: 'Archivados' },
];

type Opcion = {
  clave: string;
  etiqueta: string;
};

function porcentaje(cantidad: number, total: number): number {
  if (total === 0) return 0;

  return Math.round((cantidad / total) * 1000) / 10;
}

function crearDistribucion(
  opciones: Opcion[],
  valores: Array<string | null>,
) {
  const conteos = new Map<string, number>();

  for (const valor of valores) {
    const clave = valor ?? 'SIN_RESPONDER';

    conteos.set(clave, (conteos.get(clave) ?? 0) + 1);
  }

  return opciones.map((opcion) => {
    const cantidad = conteos.get(opcion.clave) ?? 0;

    return {
      ...opcion,
      cantidad,
      porcentaje: porcentaje(cantidad, valores.length),
    };
  });
}

@Injectable()
export class EstadisticasService {
  constructor(private readonly prisma: PrismaService) {}

  async obtenerResumen() {
    return this.prisma.$transaction(
      async (tx) => {
        // Conteos de contenido: no dependen del perfil demográfico
        // ni de la autorización estadística de los usuarios.
        const gruposArticulos = await tx.articulo.groupBy({
          by: ['estado', 'categoria'],
          _count: {
            _all: true,
          },
        });

        // Solo seleccionamos los campos necesarios para calcular
        // estadísticas. No consultamos nombre, correo ni teléfono.
        const candidatos = await tx.usuario.findMany({
          where: {
            estado: 'ACTIVO',
            mayoriaEdadDeclaradaEn: {
              not: null,
            },
            rol: {
              nombre: 'USER',
            },
          },
          select: {
            id: true,
            creadoEn: true,
            correoVerificadoEn: true,
            rangoEdad: true,
            sexo: true,
            tradicionFavorita: true,
            registrosPrivacidad: {
              where: {
                finalidad: 'ESTADISTICAS',
              },
              orderBy: [
                { registradoEn: 'desc' },
                { id: 'desc' },
              ],
              take: 1,
              select: {
                aceptado: true,
                versionAviso: true,
              },
            },
          },
        });

        // Primero obtenemos la última decisión, sin filtrar por
        // aceptado ni por versión. Así una negativa posterior
        // no queda sustituida por una autorización anterior.
        const participantes = candidatos.filter((usuario) => {
          const ultimaDecision =
            usuario.registrosPrivacidad[0];

          return (
            ultimaDecision?.aceptado === true &&
            ultimaDecision.versionAviso ===
              VERSION_AVISO_PRIVACIDAD
          );
        });

        const idsParticipantes = participantes.map(
          (usuario) => usuario.id,
        );

        const filtroComentarios: Prisma.ComentarioWhereInput = {
          usuarioId: {
            in: idsParticipantes,
          },
          estado: 'VISIBLE',
          articulo: {
            estado: 'PUBLICADO',
          },
        };

        // Estas consultas agrupan en la base de datos:
        // no cargamos el contenido de los comentarios.
        const comentariosPorUsuario =
          idsParticipantes.length === 0
            ? []
            : await tx.comentario.groupBy({
                by: ['usuarioId'],
                where: filtroComentarios,
                _count: {
                  _all: true,
                },
              });

        const comentariosPorArticulo =
          idsParticipantes.length === 0
            ? []
            : await tx.comentario.groupBy({
                by: ['articuloId'],
                where: filtroComentarios,
                _count: {
                  _all: true,
                },
              });

        const idsArticulos = comentariosPorArticulo.map(
          (grupo) => grupo.articuloId,
        );

        const articulosConComentarios =
          idsArticulos.length === 0
            ? []
            : await tx.articulo.findMany({
                where: {
                  id: {
                    in: idsArticulos,
                  },
                },
                select: {
                  id: true,
                  titulo: true,
                  slug: true,
                  categoria: true,
                },
              });

        const totalArticulos = gruposArticulos.reduce(
          (total, grupo) => total + grupo._count._all,
          0,
        );

        const articulosPorEstado = ESTADOS_ARTICULO.map(
          (opcion) => ({
            ...opcion,
            cantidad: gruposArticulos
              .filter((grupo) => grupo.estado === opcion.clave)
              .reduce(
                (total, grupo) => total + grupo._count._all,
                0,
              ),
          }),
        );

        const articulosPorCategoria = CATEGORIAS.map(
          (opcion) => {
            const grupos = gruposArticulos.filter(
              (grupo) => grupo.categoria === opcion.clave,
            );

            function contar(estado: string) {
              return grupos
                .filter((grupo) => grupo.estado === estado)
                .reduce(
                  (total, grupo) => total + grupo._count._all,
                  0,
                );
            }

            return {
              ...opcion,
              total: grupos.reduce(
                (total, grupo) => total + grupo._count._all,
                0,
              ),
              publicados: contar('PUBLICADO'),
              borradores: contar('BORRADOR'),
              archivados: contar('ARCHIVADO'),
            };
          },
        );

        const totalParticipantes = participantes.length;

        const correosVerificados = participantes.filter(
          (usuario) => usuario.correoVerificadoEn !== null,
        ).length;

        const totalComentarios = comentariosPorUsuario.reduce(
          (total, grupo) => total + grupo._count._all,
          0,
        );

        const usuariosQueComentaron =
          comentariosPorUsuario.length;

        const distribucionEdad = crearDistribucion(
          EDADES,
          participantes.map((usuario) => usuario.rangoEdad),
        );

        const distribucionSexo = crearDistribucion(
          SEXOS,
          participantes.map((usuario) => usuario.sexo),
        );

        const distribucionTradicion = crearDistribucion(
          TRADICIONES,
          participantes.map(
            (usuario) => usuario.tradicionFavorita,
          ),
        );

        const tradicionPorEdad = TRADICIONES.map(
          (tradicion) => {
            const personas = participantes.filter(
              (usuario) =>
                (usuario.tradicionFavorita ??
                  'SIN_RESPONDER') === tradicion.clave,
            );

            return {
              ...tradicion,
              total: personas.length,
              edades: crearDistribucion(
                EDADES,
                personas.map((usuario) => usuario.rangoEdad),
              ),
            };
          },
        );

        const tradicionPorSexo = TRADICIONES.map(
          (tradicion) => {
            const personas = participantes.filter(
              (usuario) =>
                (usuario.tradicionFavorita ??
                  'SIN_RESPONDER') === tradicion.clave,
            );

            return {
              ...tradicion,
              total: personas.length,
              sexos: crearDistribucion(
                SEXOS,
                personas.map((usuario) => usuario.sexo),
              ),
            };
          },
        );

        const conteoPorArticulo = new Map(
          comentariosPorArticulo.map((grupo) => [
            grupo.articuloId,
            grupo._count._all,
          ]),
        );

        const comentariosPorCategoria = CATEGORIAS.map(
          (categoria) => ({
            ...categoria,
            cantidad: articulosConComentarios
              .filter(
                (articulo) =>
                  articulo.categoria === categoria.clave,
              )
              .reduce(
                (total, articulo) =>
                  total +
                  (conteoPorArticulo.get(articulo.id) ?? 0),
                0,
              ),
          }),
        );

        const articulosMasComentados = articulosConComentarios
          .map((articulo) => ({
            titulo: articulo.titulo,
            slug: articulo.slug,
            categoria: articulo.categoria,
            comentarios:
              conteoPorArticulo.get(articulo.id) ?? 0,
          }))
          .sort(
            (a, b) =>
              b.comentarios - a.comentarios ||
              a.slug.localeCompare(b.slug),
          )
          .slice(0, 5);

        // Mes de creación de las cuentas que actualmente integran
        // la muestra. No representa un histórico de consentimientos.
        const ahora = new Date();
        const formatoMes = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'America/Mexico_City',
          year: 'numeric',
          month: '2-digit',
        });

        function obtenerMes(fecha: Date) {
          const partes = formatoMes.formatToParts(fecha);

          const anio = partes.find(
            (parte) => parte.type === 'year',
          )!.value;

          const mes = partes.find(
            (parte) => parte.type === 'month',
          )!.value;

          return `${anio}-${mes}`;
        }

        const mesActual = obtenerMes(ahora);
        const [anioActual, numeroMesActual] = mesActual
          .split('-')
          .map(Number);

        const conteosMensuales = new Map<string, number>();

        for (const usuario of participantes) {
          const mes = obtenerMes(usuario.creadoEn);

          conteosMensuales.set(
            mes,
            (conteosMensuales.get(mes) ?? 0) + 1,
          );
        }

        const registrosPorMes = Array.from(
          { length: 12 },
          (_, indice) => {
            const fecha = new Date(
              Date.UTC(
                anioActual,
                numeroMesActual - 1 - 11 + indice,
                1,
              ),
            );

            const mes = [
              fecha.getUTCFullYear(),
              String(fecha.getUTCMonth() + 1).padStart(2, '0'),
            ].join('-');

            return {
              mes,
              cantidad: conteosMensuales.get(mes) ?? 0,
            };
          },
        );

        return {
          generadoEn: ahora.toISOString(),
          versionAviso: VERSION_AVISO_PRIVACIDAD,
          alcance: {
            personas:
              'Cuentas USER activas, con declaración de mayoría de edad y última autorización estadística aceptada para el aviso vigente.',
            comentarios:
              'Comentarios visibles en artículos publicados, escritos por las personas incluidas en la muestra actual.',
            registrosPorMes:
              'Fecha de creación de las cuentas de la muestra actual, durante los últimos 12 meses.',
            zonaHoraria: 'America/Mexico_City',
            advertencia:
              'Los resultados describen una muestra voluntaria. La tradición favorita representa interés, no práctica de la actividad.',
          },
          contenido: {
            totalArticulos,
            porEstado: articulosPorEstado,
            porCategoria: articulosPorCategoria,
          },
          comunidad: {
            totalParticipantes,
            correosVerificados,
            porcentajeCorreosVerificados: porcentaje(
              correosVerificados,
              totalParticipantes,
            ),
            porEdad: distribucionEdad,
            porSexo: distribucionSexo,
            porTradicion: distribucionTradicion,
            registrosPorMes,
          },
          cruces: {
            tradicionPorEdad,
            tradicionPorSexo,
          },
          participacion: {
            usuariosQueComentaron,
            porcentajeUsuariosQueComentaron: porcentaje(
              usuariosQueComentaron,
              totalParticipantes,
            ),
            totalComentarios,
            comentariosPorCategoria,
            articulosMasComentados,
          },
        };
      },
      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.RepeatableRead,
        maxWait: 5000,
        timeout: 15000,
      },
    );
  }
}