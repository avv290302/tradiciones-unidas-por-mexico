import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from '../auth/auth.service.js';
import { ActualizarDatosDto } from './dto/actualizar-datos.dto.js';
import { EliminarCuentaDto } from './dto/eliminar-cuenta.dto.js';
import { CambiarContrasenaDto } from './dto/cambiar-contrasena.dto.js';

type Intentos = {
  cantidad: number;
  venceEn: number;
};

@Injectable()
export class CuentaService {
  private readonly intentosSeguridad = new Map<string, Intentos>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  private async obtenerCuenta(token: string) {
    const sesion = await this.authService.obtenerSesion(token);

    const cuenta = await this.prisma.usuario.findUnique({
      where: {
        id: sesion.usuario.id,
      },
      select: {
        id: true,
        estado: true,
        versionSesion: true,
        contrasenaHash: true,
      },
    });

    if (!cuenta || cuenta.estado !== 'ACTIVO') {
      throw new UnauthorizedException(
        'Tu sesión no está disponible. Inicia sesión nuevamente.',
      );
    }

    // Comprueba que el token siga siendo válido después
    // de consultar la versión actual de la cuenta.
    await this.authService.obtenerSesion(token);

    return cuenta;
  }

  private reservarIntento(usuarioId: string) {
    const ahora = Date.now();

    for (const [id, registro] of this.intentosSeguridad) {
      if (registro.venceEn <= ahora) {
        this.intentosSeguridad.delete(id);
      }
    }

    let registro = this.intentosSeguridad.get(usuarioId);

    if (!registro) {
      if (this.intentosSeguridad.size >= 10000) {
        throw new ServiceUnavailableException(
          'No podemos procesar esta solicitud ahora. Intenta más tarde.',
        );
      }

      registro = {
        cantidad: 0,
        venceEn: ahora + 15 * 60 * 1000,
      };

      this.intentosSeguridad.set(usuarioId, registro);
    }

    if (registro.cantidad >= 5) {
      const segundos = Math.max(
        1,
        Math.ceil((registro.venceEn - ahora) / 1000),
      );

      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message:
            `Has realizado demasiados intentos. Espera ${segundos} segundos antes de volver a intentar.`,
          reintentarEnSegundos: segundos,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    registro.cantidad += 1;
  }

  private async ejecutarTransaccion<T>(
    operacion: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    for (let intento = 0; intento < 3; intento += 1) {
      try {
        return await this.prisma.$transaction(operacion, {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable,
        });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2034'
        ) {
          if (intento < 2) continue;

          throw new ServiceUnavailableException(
            'Hubo cambios simultáneos en la cuenta. Intenta nuevamente.',
          );
        }

        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2003'
        ) {
          throw new ConflictException(
            'La cuenta tiene información relacionada que impide completar esta operación. No se aplicaron los cambios.',
          );
        }

        throw error;
      }
    }

    throw new ServiceUnavailableException(
      'No se pudo completar la operación.',
    );
  }

  async actualizarDatos(token: string, datos: ActualizarDatosDto) {
    const cuenta = await this.obtenerCuenta(token);

    const usuario = await this.ejecutarTransaccion(async (tx) => {
      const actualizado = await tx.usuario.updateMany({
        where: {
          id: cuenta.id,
          estado: 'ACTIVO',
          versionSesion: cuenta.versionSesion,
        },
        data: {
          nombre: datos.nombre,
          telefono: datos.telefono,
        },
      });

      if (actualizado.count !== 1) {
        throw new UnauthorizedException(
          'Tu sesión cambió. Inicia sesión nuevamente.',
        );
      }

      return tx.usuario.findUniqueOrThrow({
        where: {
          id: cuenta.id,
        },
        select: {
          nombre: true,
          telefono: true,
        },
      });
    });

    return {
      mensaje: 'Tus datos fueron actualizados correctamente.',
      usuario,
    };
  }

  async cambiarContrasena(
    token: string,
    datos: CambiarContrasenaDto,
  ) {
    const cuenta = await this.obtenerCuenta(token);

    this.reservarIntento(cuenta.id);

    const contrasenaValida = await argon2.verify(
      cuenta.contrasenaHash,
      datos.contrasenaActual,
    );

    if (!contrasenaValida) {
      throw new BadRequestException(
        'La contraseña actual no es correcta.',
      );
    }

    if (datos.contrasenaActual === datos.contrasenaNueva) {
      throw new BadRequestException(
        'La nueva contraseña debe ser diferente de la actual.',
      );
    }

    // El cálculo del hash ocurre antes de abrir la transacción.
    const contrasenaHash = await argon2.hash(
      datos.contrasenaNueva,
      {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
      },
    );

    await this.ejecutarTransaccion(async (tx) => {
      // También verificamos la versión y el hash anterior.
      // Esto evita sobrescribir otro cambio concurrente.
      const actualizado = await tx.usuario.updateMany({
        where: {
          id: cuenta.id,
          estado: 'ACTIVO',
          versionSesion: cuenta.versionSesion,
          contrasenaHash: cuenta.contrasenaHash,
        },
        data: {
          contrasenaHash,
          versionSesion: {
            increment: 1,
          },
        },
      });

      if (actualizado.count !== 1) {
        throw new UnauthorizedException(
          'Tu sesión o contraseña cambió. Inicia sesión nuevamente.',
        );
      }

      // Un enlace de recuperación anterior no debe poder
      // volver a cambiar la contraseña después de esta operación.
      await tx.recuperacionContrasena.deleteMany({
        where: {
          usuarioId: cuenta.id,
        },
      });
    });

    this.intentosSeguridad.delete(cuenta.id);

    return {
      mensaje:
        'Tu contraseña fue actualizada. Las sesiones anteriores fueron invalidadas. Inicia sesión con tu nueva contraseña.',
    };
  }

  async eliminarCuenta(token: string, datos: EliminarCuentaDto) {
    const cuenta = await this.obtenerCuenta(token);

    this.reservarIntento(cuenta.id);

    const contrasenaValida = await argon2.verify(
      cuenta.contrasenaHash,
      datos.contrasena,
    );

    if (!contrasenaValida) {
      throw new BadRequestException(
        'La contraseña actual no es correcta.',
      );
    }

    await this.ejecutarTransaccion(async (tx) => {
      const actual = await tx.usuario.findUnique({
        where: {
          id: cuenta.id,
        },
        select: {
          id: true,
          estado: true,
          versionSesion: true,
          contrasenaHash: true,
          rol: {
            select: {
              nombre: true,
            },
          },
        },
      });

      if (
        !actual ||
        actual.estado !== 'ACTIVO' ||
        actual.versionSesion !== cuenta.versionSesion ||
        actual.contrasenaHash !== cuenta.contrasenaHash
      ) {
        throw new UnauthorizedException(
          'Tu sesión o contraseña cambió. Inicia sesión nuevamente.',
        );
      }

      if (actual.rol.nombre === 'ADMIN') {
        const administradores = await tx.usuario.count({
          where: {
            estado: 'ACTIVO',
            rol: {
              nombre: 'ADMIN',
            },
          },
        });

        if (administradores <= 1) {
          throw new ConflictException(
            'No puedes eliminar la cuenta del último administrador activo.',
          );
        }
      }

      const articulos = await tx.articulo.count({
        where: {
          autorId: actual.id,
        },
      });

      if (articulos > 0) {
        throw new ConflictException(
          'Tu cuenta tiene artículos a su nombre. Primero debe resolverse la autoría de esas publicaciones.',
        );
      }

      await tx.comentario.deleteMany({
        where: {
          usuarioId: actual.id,
        },
      });

      await tx.registroPrivacidad.deleteMany({
        where: {
          usuarioId: actual.id,
        },
      });

      await tx.verificacionCorreo.deleteMany({
        where: {
          usuarioId: actual.id,
        },
      });

      await tx.recuperacionContrasena.deleteMany({
        where: {
          usuarioId: actual.id,
        },
      });

      const eliminado = await tx.usuario.deleteMany({
        where: {
          id: actual.id,
          estado: 'ACTIVO',
          versionSesion: cuenta.versionSesion,
          contrasenaHash: cuenta.contrasenaHash,
        },
      });

      if (eliminado.count !== 1) {
        throw new UnauthorizedException(
          'La cuenta cambió durante la solicitud. Inicia sesión nuevamente.',
        );
      }
    });

    this.intentosSeguridad.delete(cuenta.id);

    return {
      mensaje: 'Tu cuenta fue eliminada correctamente.',
    };
  }
}