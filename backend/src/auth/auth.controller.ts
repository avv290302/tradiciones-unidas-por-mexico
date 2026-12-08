import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegistroDto } from './dto/registro.dto.js';
import { PerfilDto } from './dto/perfil.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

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

  private obtenerToken(request: Request): string {
    const cookies = request.cookies as
      | Record<string, unknown>
      | undefined;

    const token = cookies?.tradiciones_access;

    if (typeof token !== 'string' || !token) {
      throw new UnauthorizedException('Debes iniciar sesión.');
    }

    return token;
  }

  @Post('registro')
  @Header('Cache-Control', 'no-store')
  registrar(
    @Body() datos: RegistroDto,
    @Req() request: Request,
  ) {
    this.comprobarOrigen(request);

    return this.authService.registrar(datos);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async iniciarSesion(
    @Body() datos: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.comprobarOrigen(request);

    const resultado = await this.authService.iniciarSesion(datos);

    response.cookie('tradiciones_access', resultado.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 15 * 60 * 1000,
    });

    return {
      mensaje: 'Inicio de sesión correcto.',
      usuario: resultado.usuario,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  cerrarSesion(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.comprobarOrigen(request);

    response.clearCookie('tradiciones_access', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    return {
      mensaje: 'Sesión cerrada correctamente.',
    };
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  obtenerSesion(@Req() request: Request) {
    return this.authService.obtenerSesion(
      this.obtenerToken(request),
    );
  }

  @Put('perfil')
  @Header('Cache-Control', 'no-store')
  actualizarPerfil(
    @Body() datos: PerfilDto,
    @Req() request: Request,
  ) {
    this.comprobarOrigen(request);

    return this.authService.actualizarPerfil(
      this.obtenerToken(request),
      datos,
    );
  }
}