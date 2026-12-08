import {
  Body,
  Controller,
  ForbiddenException,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service.js';
import { ConfirmarCorreoDto } from './dto/confirmar-correo.dto.js';
import { VerificacionCorreoService } from './verificacion-correo.service.js';

@Controller('auth/correo')
export class VerificacionCorreoController {
  constructor(
    private readonly authService: AuthService,
    private readonly verificacionCorreoService:
      VerificacionCorreoService,
  ) {}

  private comprobarOrigen(request: Request): void {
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

  @Post('solicitar')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async solicitar(@Req() request: Request) {
    this.comprobarOrigen(request);

    const cookies = request.cookies as
      | Record<string, unknown>
      | undefined;

    const token = cookies?.tradiciones_access;

    if (typeof token !== 'string' || !token) {
      throw new UnauthorizedException('Debes iniciar sesión.');
    }

    const { usuario } =
      await this.authService.obtenerSesion(token);

    // El destinatario se obtiene de la cuenta autenticada,
    // nunca de una dirección enviada por el cliente.
    return this.verificacionCorreoService.solicitar(usuario.id);
  }

  @Post('confirmar')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  confirmar(
    @Body() datos: ConfirmarCorreoDto,
    @Req() request: Request,
  ) {
    this.comprobarOrigen(request);

    return this.verificacionCorreoService.confirmar(datos.token);
  }
}