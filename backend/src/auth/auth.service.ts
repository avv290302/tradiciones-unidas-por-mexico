import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RegistroDto } from './dto/registro.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { PerfilDto } from './dto/perfil.dto.js';
import { VERSION_AVISO_PRIVACIDAD } from './privacidad.constants.js';
import { VerificacionCorreoService } from './verificacion-correo.service.js';

const seleccionUsuario = {
  id: true,
  nombre: true,
  correoNormalizado: true,
  telefono: true,
  estado: true,
  correoVerificadoEn: true,
  versionSesion: true,
  rangoEdad: true,
  sexo: true,
  tradicionFavorita: true,
  mayoriaEdadDeclaradaEn: true,
  rol: {
    select: {
      nombre: true,
    },
  },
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
} satisfies Prisma.UsuarioSelect;

type UsuarioSeleccionado = Prisma.UsuarioGetPayload<{
  select: typeof seleccionUsuario;
}>;

type DatosSesion = {
  usuarioId: string;
  versionSesion: number;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly verificacionCorreoService: VerificacionCorreoService,
  ) {}

  private presentarUsuario(usuario: UsuarioSeleccionado) {
    const ultimaDecision = usuario.registrosPrivacidad[0];

    const autorizacionVigente =
      ultimaDecision?.aceptado === true &&
      ultimaDecision.versionAviso === VERSION_AVISO_PRIVACIDAD;

    return {
      id: usuario.id,
      nombre: usuario.nombre,
      correoNormalizado: usuario.correoNormalizado,
      telefono: usuario.telefono,
      correoVerificado: usuario.correoVerificadoEn !== null,
      rol: usuario.rol.nombre,
      rangoEdad: usuario.rangoEdad,
      sexo: usuario.sexo,
      tradicionFavorita: usuario.tradicionFavorita,
      mayoriaEdadDeclarada:
        usuario.mayoriaEdadDeclaradaEn !== null,
      aceptaEstadisticas: autorizacionVigente,
      versionAvisoEstadisticas:
        ultimaDecision?.versionAviso ?? null,
    };
  }

  private async leerSesion(token: string): Promise<DatosSesion> {
    try {
      const payload = await this.jwtService.verifyAsync<{
        sub?: unknown;
        versionSesion?: unknown;
      }>(token);

      if (
        typeof payload.sub !== 'string' ||
        !payload.sub ||
        typeof payload.versionSesion !== 'number' ||
        !Number.isSafeInteger(payload.versionSesion) ||
        payload.versionSesion < 0
      ) {
        throw new Error('Token inválido.');
      }

      return {
        usuarioId: payload.sub,
        versionSesion: payload.versionSesion,
      };
    } catch {
      throw new UnauthorizedException(
        'La sesión no es válida o expiró. Inicia sesión nuevamente.',
      );
    }
  }

  async registrar(datos: RegistroDto) {
    const rol = await this.prisma.rol.findUnique({
      where: { nombre: 'USER' },
    });

    if (!rol) {
      throw new InternalServerErrorException(
        'No se pudo completar el registro.',
      );
    }

    const contrasenaHash = await argon2.hash(datos.contrasena, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    const usuario = await this.prisma.usuario
      .create({
        data: {
          nombre: datos.nombre,
          correoNormalizado: datos.correo,
          telefono: datos.telefono,
          contrasenaHash,
          rolId: rol.id,
          rangoEdad: datos.rangoEdad ?? null,
          sexo: datos.sexo ?? null,
          tradicionFavorita: datos.tradicionFavorita ?? null,

          // El DTO exige declaraMayorEdad === true.
          // La fecha la determina el servidor.
          mayoriaEdadDeclaradaEn: new Date(),

          registrosPrivacidad: {
            create: [
              {
                finalidad: 'AVISO_PRIVACIDAD',
                aceptado: datos.aceptaAvisoPrivacidad,
                versionAviso: VERSION_AVISO_PRIVACIDAD,
              },
              {
                finalidad: 'ESTADISTICAS',
                aceptado: datos.aceptaEstadisticas,
                versionAviso: VERSION_AVISO_PRIVACIDAD,
              },
            ],
          },
        },
        select: {
          id: true,
          nombre: true,
          correoNormalizado: true,
          creadoEn: true,
          rol: {
            select: { nombre: true },
          },
        },
      })
      .catch((error: unknown) => {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          throw new ConflictException(
            'El correo ya está registrado.',
          );
        }

        throw error;
      });

    let correoVerificacionEnviado = false;

    try {
      await this.verificacionCorreoService.solicitar(usuario.id);
      correoVerificacionEnviado = true;
    } catch {
      this.logger.warn(
        'Una cuenta fue creada, pero no se pudo completar el envío automático de verificación.',
      );
    }

    return {
      mensaje: correoVerificacionEnviado
        ? 'Cuenta creada correctamente. Revisa tu correo para verificar tu dirección.'
        : 'Cuenta creada correctamente, pero no pudimos enviar el enlace. Inicia sesión y solicita otro desde Mi cuenta.',
      correoVerificacionEnviado,
      usuario,
    };
  }

  async iniciarSesion(datos: LoginDto) {
    const usuario = await this.prisma.usuario.findUnique({
      where: {
        correoNormalizado: datos.correo,
      },
      select: {
        ...seleccionUsuario,
        contrasenaHash: true,
      },
    });

    if (!usuario) {
      throw new UnauthorizedException(
        'Correo o contraseña incorrectos.',
      );
    }

    const contrasenaValida = await argon2.verify(
      usuario.contrasenaHash,
      datos.contrasena,
    );

    if (!contrasenaValida || usuario.estado !== 'ACTIVO') {
      throw new UnauthorizedException(
        'Correo o contraseña incorrectos.',
      );
    }

    const token = await this.jwtService.signAsync({
      sub: usuario.id,
      versionSesion: usuario.versionSesion,
    });

    return {
      token,
      usuario: this.presentarUsuario(usuario),
    };
  }

  async obtenerSesion(token: string) {
    const sesion = await this.leerSesion(token);

    const usuario = await this.prisma.usuario.findUnique({
      where: {
        id: sesion.usuarioId,
      },
      select: seleccionUsuario,
    });

    if (
      !usuario ||
      usuario.estado !== 'ACTIVO' ||
      usuario.versionSesion !== sesion.versionSesion
    ) {
      throw new UnauthorizedException(
        'La sesión no está disponible. Inicia sesión nuevamente.',
      );
    }

    return {
      usuario: this.presentarUsuario(usuario),
    };
  }

  async actualizarPerfil(token: string, datos: PerfilDto) {
    const sesion = await this.leerSesion(token);

    for (let intento = 0; intento < 3; intento += 1) {
      try {
        const usuario = await this.prisma.$transaction(
          async (tx) => {
            const actual = await tx.usuario.findUnique({
              where: {
                id: sesion.usuarioId,
              },
              select: {
                id: true,
                estado: true,
                versionSesion: true,
                mayoriaEdadDeclaradaEn: true,
              },
            });

            if (
              !actual ||
              actual.estado !== 'ACTIVO' ||
              actual.versionSesion !== sesion.versionSesion
            ) {
              throw new UnauthorizedException(
                'La sesión no está disponible. Inicia sesión nuevamente.',
              );
            }

            // Solo actualizamos los campos permitidos del perfil.
            const actualizado = await tx.usuario.updateMany({
              where: {
                id: actual.id,
                estado: 'ACTIVO',
                versionSesion: sesion.versionSesion,
              },
              data: {
                rangoEdad: datos.rangoEdad ?? null,
                sexo: datos.sexo ?? null,
                tradicionFavorita:
                  datos.tradicionFavorita ?? null,
                mayoriaEdadDeclaradaEn:
                  actual.mayoriaEdadDeclaradaEn ?? new Date(),
              },
            });

            if (actualizado.count !== 1) {
              throw new UnauthorizedException(
                'La sesión cambió. Inicia sesión nuevamente.',
              );
            }

            // Agregamos decisiones nuevas sin borrar el historial.
            await tx.registroPrivacidad.createMany({
              data: [
                {
                  usuarioId: actual.id,
                  finalidad: 'AVISO_PRIVACIDAD',
                  aceptado: datos.aceptaAvisoPrivacidad,
                  versionAviso: VERSION_AVISO_PRIVACIDAD,
                },
                {
                  usuarioId: actual.id,
                  finalidad: 'ESTADISTICAS',
                  aceptado: datos.aceptaEstadisticas,
                  versionAviso: VERSION_AVISO_PRIVACIDAD,
                },
              ],
            });

            return tx.usuario.findUniqueOrThrow({
              where: {
                id: actual.id,
              },
              select: seleccionUsuario,
            });
          },
          {
            isolationLevel:
              Prisma.TransactionIsolationLevel.Serializable,
          },
        );

        return {
          mensaje: 'Tu perfil fue actualizado correctamente.',
          usuario: this.presentarUsuario(usuario),
        };
      } catch (error) {
        const conflicto =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2034';

        if (!conflicto) {
          throw error;
        }

        if (intento === 2) {
          throw new ServiceUnavailableException(
            'No pudimos guardar los cambios. Intenta nuevamente.',
          );
        }
      }
    }

    throw new ServiceUnavailableException(
      'No pudimos guardar los cambios.',
    );
  }
}