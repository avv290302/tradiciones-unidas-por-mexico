import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type {
  CanActivate,
  ExecutionContext,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SolicitudConSesion } from './sesion.guard.js';

@Injectable()
export class CorreoVerificadoGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<SolicitudConSesion>();

    const sesion = request.usuarioAutenticado;

    if (!sesion) {
      throw new UnauthorizedException('Debes iniciar sesión.');
    }

    const usuario = await this.prisma.usuario.findUnique({
      where: {
        id: sesion.id,
      },
      select: {
        estado: true,
        correoVerificadoEn: true,
      },
    });

    if (!usuario || usuario.estado !== 'ACTIVO') {
      throw new UnauthorizedException(
        'La sesión no está disponible.',
      );
    }

    if (usuario.correoVerificadoEn === null) {
      throw new ForbiddenException({
        statusCode: 403,
        error: 'Forbidden',
        codigo: 'CORREO_NO_VERIFICADO',
        message:
          'Verifica tu correo electrónico para publicar comentarios.',
      });
    }

    return true;
  }
}