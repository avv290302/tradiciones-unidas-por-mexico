import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import * as argon2 from 'argon2';
import nodemailer from 'nodemailer';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const DURACION_ENLACE_MS = 30 * 60 * 1000;
const ESPERA_REENVIO_MS = 60 * 1000;
const MAXIMO_ENVIOS_SIMULTANEOS = 10;

type ConfiguracionCorreo = {
  host: string;
  puerto: number;
  usuario: string;
  contrasena: string;
  remitente: string;
  enlace: URL;
};

@Injectable()
export class RecuperacionContrasenaService {
  private readonly logger = new Logger(
    RecuperacionContrasenaService.name,
  );

  private enviosEnCurso = 0;

  constructor(private readonly prisma: PrismaService) {}

  private calcularHash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private enlaceInvalido(): BadRequestException {
    return new BadRequestException(
      'El enlace no es válido, ya fue utilizado o ha expirado. Solicita uno nuevo.',
    );
  }

  private configurarCorreo(): ConfiguracionCorreo {
    const host = process.env.SMTP_HOST;
    const puerto = Number(process.env.SMTP_PORT);
    const usuario = process.env.SMTP_USER;
    const contrasena = process.env.SMTP_PASSWORD;
    const remitente = process.env.MAIL_FROM;
    const frontend = process.env.FRONTEND_URL;

    if (
      !host ||
      puerto !== 465 ||
      !usuario ||
      !contrasena ||
      !remitente ||
      !frontend
    ) {
      throw new ServiceUnavailableException(
        'El servicio de recuperación no está disponible. Intenta más tarde.',
      );
    }

    let enlace: URL;

    try {
      enlace = new URL('/restablecer-contrasena', frontend);

      const esLocal =
        enlace.protocol === 'http:' &&
        ['localhost', '127.0.0.1'].includes(enlace.hostname) &&
        process.env.NODE_ENV !== 'production';

      if (
        enlace.username ||
        enlace.password ||
        (enlace.protocol !== 'https:' && !esLocal)
      ) {
        throw new Error('Dirección no permitida.');
      }
    } catch {
      throw new ServiceUnavailableException(
        'El servicio de recuperación no está disponible. Intenta más tarde.',
      );
    }

    return {
      host,
      puerto,
      usuario,
      contrasena,
      remitente,
      enlace,
    };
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
        const conflicto =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          (error.code === 'P2034' || error.code === 'P2002');

        if (!conflicto) {
          throw error;
        }

        if (intento === 2) {
          throw new ServiceUnavailableException(
            'No pudimos completar la operación. Intenta nuevamente.',
          );
        }
      }
    }

    throw new ServiceUnavailableException(
      'No pudimos completar la operación.',
    );
  }

  solicitar(correo: string) {
    // Se revisa antes de consultar si existe la cuenta.
    const configuracion = this.configurarCorreo();

    if (this.enviosEnCurso >= MAXIMO_ENVIOS_SIMULTANEOS) {
      throw new ServiceUnavailableException(
        'El servicio está ocupado. Intenta nuevamente en un minuto.',
      );
    }

    this.enviosEnCurso += 1;

    // La respuesta HTTP no espera a la consulta ni al envío SMTP.
    // Todos los errores del trabajo se manejan aquí.
    void this.procesarSolicitud(correo, configuracion)
      .catch(() => {
        this.logger.warn(
          'No se pudo completar una solicitud de recuperación.',
        );
      })
      .finally(() => {
        this.enviosEnCurso -= 1;
      });

    return {
      mensaje:
        'Si existe una cuenta activa con ese correo, recibirás un enlace para recuperar tu contraseña. Revisa también la carpeta de spam.',
      reintentarEnSegundos: 60,
    };
  }

  private async procesarSolicitud(
    correo: string,
    configuracion: ConfiguracionCorreo,
  ): Promise<void> {
    const token = randomBytes(32).toString('hex');
    const tokenHash = this.calcularHash(token);

    const reserva = await this.ejecutarTransaccion(async (tx) => {
      const usuario = await tx.usuario.findUnique({
        where: {
          correoNormalizado: correo,
        },
        select: {
          id: true,
          estado: true,
          correoNormalizado: true,
        },
      });

      if (!usuario || usuario.estado !== 'ACTIVO') {
        return null;
      }

      const anterior = await tx.recuperacionContrasena.findUnique({
        where: {
          usuarioId: usuario.id,
        },
        select: {
          ultimoEnvioEn: true,
        },
      });

      const ahora = new Date();

      if (
        anterior &&
        ahora.getTime() - anterior.ultimoEnvioEn.getTime() <
          ESPERA_REENVIO_MS
      ) {
        // Conservamos el mismo mensaje público.
        return null;
      }

      const datos = {
        correo: usuario.correoNormalizado,
        tokenHash,
        expiraEn: new Date(
          ahora.getTime() + DURACION_ENLACE_MS,
        ),
        utilizadoEn: null,
        ultimoEnvioEn: ahora,
      };

      await tx.recuperacionContrasena.upsert({
        where: {
          usuarioId: usuario.id,
        },
        create: {
          usuarioId: usuario.id,
          ...datos,
        },
        update: datos,
      });

      return {
        usuarioId: usuario.id,
        correo: usuario.correoNormalizado,
      };
    });

    if (!reserva) return;

    const enlace = new URL(configuracion.enlace.toString());

    enlace.hash = new URLSearchParams({ token }).toString();

    const transporte = nodemailer.createTransport({
      host: configuracion.host,
      port: configuracion.puerto,
      secure: true,
      auth: {
        user: configuracion.usuario,
        pass: configuracion.contrasena,
      },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 30000,
      logger: false,
      debug: false,
    });

    try {
      const resultado = await transporte.sendMail({
        from: {
          name: 'Tradiciones Unidas por México',
          address: configuracion.remitente,
        },
        to: reserva.correo,
        subject: 'Recupera tu contraseña — Tradiciones Unidas por México',
        text: [
          'Hola:',
          '',
          'Recibimos una solicitud para cambiar la contraseña de tu cuenta.',
          '',
          'Abre este enlace y escribe tu nueva contraseña:',
          enlace.toString(),
          '',
          'El enlace vence en 30 minutos y solo puede utilizarse una vez.',
          'Si solicitaste varios enlaces, utiliza el más reciente.',
          '',
          'Al completar el cambio, tus sesiones anteriores dejarán de ser válidas.',
          '',
          'Si no solicitaste este cambio, ignora este mensaje.',
          'Tu contraseña seguirá siendo la misma hasta que completes el formulario.',
          '',
          'Comunidad de Tradiciones Unidas por México.',
          'Desde Zacatecas, unidos por nuestras tradiciones.',
        ].join('\n'),
      });

      if (resultado.accepted.length === 0) {
        throw new Error('Mensaje no aceptado.');
      }
    } catch {
      // Solo invalidamos el enlace de este intento fallido.
      await this.prisma.recuperacionContrasena.updateMany({
        where: {
          usuarioId: reserva.usuarioId,
          tokenHash,
          utilizadoEn: null,
        },
        data: {
          utilizadoEn: new Date(),
        },
      });

      throw new Error('No se pudo enviar la recuperación.');
    } finally {
      transporte.close();
    }
  }

  async restablecer(token: string, contrasena: string) {
    const tokenHash = this.calcularHash(token);

    // Descartamos enlaces inválidos antes de calcular Argon2.
    const preliminar =
      await this.prisma.recuperacionContrasena.findUnique({
        where: { tokenHash },
        select: {
          utilizadoEn: true,
          expiraEn: true,
        },
      });

    if (
      !preliminar ||
      preliminar.utilizadoEn !== null ||
      preliminar.expiraEn <= new Date()
    ) {
      throw this.enlaceInvalido();
    }

    const contrasenaHash = await argon2.hash(contrasena, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    await this.ejecutarTransaccion(async (tx) => {
      // Volvemos a comprobarlo dentro de la transacción.
      const recuperacion =
        await tx.recuperacionContrasena.findUnique({
          where: { tokenHash },
        });

      const ahora = new Date();

      if (
        !recuperacion ||
        recuperacion.utilizadoEn !== null ||
        recuperacion.expiraEn <= ahora
      ) {
        throw this.enlaceInvalido();
      }

      const consumido =
        await tx.recuperacionContrasena.updateMany({
          where: {
            id: recuperacion.id,
            tokenHash,
            utilizadoEn: null,
            expiraEn: { gt: ahora },
          },
          data: {
            utilizadoEn: ahora,
          },
        });

      if (consumido.count !== 1) {
        throw this.enlaceInvalido();
      }

      const actualizado = await tx.usuario.updateMany({
        where: {
          id: recuperacion.usuarioId,
          correoNormalizado: recuperacion.correo,
          estado: 'ACTIVO',
        },
        data: {
          contrasenaHash,
          versionSesion: {
            increment: 1,
          },
        },
      });

      if (actualizado.count !== 1) {
        throw this.enlaceInvalido();
      }

      // Invalidamos también enlaces de verificación pendientes.
      // No cambiamos el estado de verificación del usuario.
      await tx.verificacionCorreo.updateMany({
        where: {
          usuarioId: recuperacion.usuarioId,
          utilizadoEn: null,
        },
        data: {
          utilizadoEn: ahora,
        },
      });
    });

    return {
      mensaje:
        'Tu contraseña fue actualizada. Inicia sesión con la nueva contraseña.',
    };
  }
}