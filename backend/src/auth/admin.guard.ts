import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service.js';

export type SolicitudAdmin = Request & {
  usuarioAutenticado?: {
    id: string;
    rol: string;
  };
};

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<SolicitudAdmin>();

    const cookies = request.cookies as
      | Record<string, unknown>
      | undefined;

    const token = cookies?.tradiciones_access;

    if (typeof token !== 'string' || !token) {
      throw new UnauthorizedException('Debes iniciar sesión.');
    }

    const { usuario } = await this.authService.obtenerSesion(token);

    if (usuario.rol !== 'ADMIN') {
      throw new ForbiddenException(
        'Esta acción requiere una cuenta de administrador.',
      );
    }

    // Protege las operaciones de escritura contra otros orígenes.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      const origenPermitido =
        process.env.FRONTEND_URL ?? 'http://localhost:3000';

      const origin = request.get('origin');
      const fetchSite = request.get('sec-fetch-site');

      if (
        (origin && origin !== origenPermitido) ||
        fetchSite === 'cross-site'
      ) {
        throw new ForbiddenException('Origen no permitido.');
      }
    }

    request.usuarioAutenticado = {
      id: usuario.id,
      rol: usuario.rol,
    };

    return true;
  }
}