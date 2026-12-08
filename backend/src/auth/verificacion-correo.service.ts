    import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import nodemailer from 'nodemailer';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const DURACION_ENLACE_MS = 30 * 60 * 1000;
const ESPERA_REENVIO_MS = 60 * 1000;

@Injectable()
export class VerificacionCorreoService {
  constructor(private readonly prisma: PrismaService) {}

  private calcularHash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private enlaceInvalido(): BadRequestException {
    return new BadRequestException(
      'El enlace no es válido, ya fue utilizado o ha expirado. Solicita uno nuevo desde Mi cuenta.',
    );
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

  async solicitar(usuarioId: string) {
    const host = process.env.SMTP_HOST;
    const puerto = Number(process.env.SMTP_PORT);
    const usuarioSmtp = process.env.SMTP_USER;
    const contrasenaSmtp = process.env.SMTP_PASSWORD;
    const remitente = process.env.MAIL_FROM;
    const frontend = process.env.FRONTEND_URL;

    if (
      !host ||
      puerto !== 465 ||
      !usuarioSmtp ||
      !contrasenaSmtp ||
      !remitente ||
      !frontend
    ) {
      throw new ServiceUnavailableException(
        'El servicio de correo no está configurado correctamente.',
      );
    }

    let enlace: URL;

    try {
      enlace = new URL('/verificar-correo', frontend);

      const esLocal =
        enlace.protocol === 'http:' &&
        ['localhost', '127.0.0.1'].includes(enlace.hostname) &&
        process.env.NODE_ENV !== 'production';

      if (
        enlace.username ||
        enlace.password ||
        (enlace.protocol !== 'https:' && !esLocal)
      ) {
        throw new Error('URL no permitida.');
      }
    } catch {
      throw new ServiceUnavailableException(
        'La dirección de la plataforma no está configurada correctamente.',
      );
    }

    const token = randomBytes(32).toString('hex');
    const tokenHash = this.calcularHash(token);

    const reserva = await this.ejecutarTransaccion(async (tx) => {
      const usuario = await tx.usuario.findUnique({
        where: { id: usuarioId },
        select: {
          id: true,
          estado: true,
          correoNormalizado: true,
          correoVerificadoEn: true,
        },
      });

      if (!usuario || usuario.estado !== 'ACTIVO') {
        throw new UnauthorizedException(
          'La sesión no está disponible.',
        );
      }

      if (usuario.correoVerificadoEn !== null) {
        return null;
      }

      const anterior = await tx.verificacionCorreo.findUnique({
        where: { usuarioId },
        select: { ultimoEnvioEn: true },
      });

      const ahora = new Date();

      if (anterior) {
        const transcurrido =
          ahora.getTime() - anterior.ultimoEnvioEn.getTime();

        if (transcurrido < ESPERA_REENVIO_MS) {
          const segundos = Math.ceil(
            (ESPERA_REENVIO_MS - transcurrido) / 1000,
          );

          throw new HttpException(
            {
              statusCode: HttpStatus.TOO_MANY_REQUESTS,
              codigo: 'ESPERA_REENVIO',
              message:
                `Espera ${segundos} segundos antes de solicitar otro enlace.`,
              reintentarEnSegundos: segundos,
            },
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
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

      await tx.verificacionCorreo.upsert({
        where: { usuarioId },
        create: {
          usuarioId,
          ...datos,
        },
        update: datos,
      });

      return {
        correo: usuario.correoNormalizado,
      };
    });

    if (reserva === null) {
      return {
        mensaje: 'Tu correo electrónico ya está verificado.',
        correoVerificado: true,
      };
    }

    // El token original solo se utiliza para construir el enlace.
    // La base de datos almacena su hash.
    enlace.hash = new URLSearchParams({ token }).toString();

    const transporte = nodemailer.createTransport({
      host,
      port: puerto,
      secure: true,
      auth: {
        user: usuarioSmtp,
        pass: contrasenaSmtp,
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
          address: remitente,
        },
        to: reserva.correo,
        subject: 'Verifica tu correo — Tradiciones Unidas por México',
        text: [
          '¡Hola!',
          '',
          'Confirma tu dirección de correo para participar en los comentarios de Tradiciones Unidas por México.',
          '',
          'Abre este enlace y pulsa el botón para confirmar tu correo:',
          enlace.toString(),
          '',
          'El enlace vence en 30 minutos y solo puede utilizarse una vez.',
          'Si solicitaste varios enlaces, utiliza el más reciente.',
          '',
          'Si no solicitaste esta verificación, puedes ignorar este mensaje.',
          '',
          'Comunidad de Tradiciones Unidas por México.',
          'Desde Zacatecas, unidos por nuestras tradiciones.',
        ].join('\n'),
      });

      if (resultado.accepted.length === 0) {
        throw new Error('Mensaje no aceptado.');
      }
    } catch {
      // Invalidamos únicamente el token de este intento fallido.
      // Conservamos la espera entre reenvíos.
      await this.prisma.verificacionCorreo.updateMany({
        where: {
          usuarioId,
          tokenHash,
          utilizadoEn: null,
        },
        data: {
          utilizadoEn: new Date(),
        },
      });

      throw new ServiceUnavailableException(
        'No pudimos enviar el correo. Espera un minuto e intenta nuevamente.',
      );
    } finally {
      transporte.close();
    }

    return {
      mensaje:
        'Enviamos el enlace a tu correo. Revisa también la carpeta de spam.',
      correoVerificado: false,
      reintentarEnSegundos: 60,
    };
  }

  async confirmar(token: string) {
    const tokenHash = this.calcularHash(token);

    await this.ejecutarTransaccion(async (tx) => {
      const verificacion =
        await tx.verificacionCorreo.findUnique({
          where: { tokenHash },
        });

      const ahora = new Date();

      if (
        !verificacion ||
        verificacion.utilizadoEn !== null ||
        verificacion.expiraEn <= ahora
      ) {
        throw this.enlaceInvalido();
      }

      const consumido =
        await tx.verificacionCorreo.updateMany({
          where: {
            id: verificacion.id,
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
          id: verificacion.usuarioId,
          correoNormalizado: verificacion.correo,
          correoVerificadoEn: null,
          estado: 'ACTIVO',
        },
        data: {
          correoVerificadoEn: ahora,
        },
      });

      if (actualizado.count !== 1) {
        // Al lanzar la excepción se revierte la transacción.
        throw this.enlaceInvalido();
      }
    });

    return {
      mensaje:
        'Tu correo fue verificado correctamente. Ya puedes publicar comentarios con tu sesión iniciada.',
      correoVerificado: true,
    };
  }
}