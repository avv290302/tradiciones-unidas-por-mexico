import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Header,
  HttpCode,
  HttpStatus,
  Put,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { CuentaService } from './cuenta.service.js';
import { ActualizarDatosDto } from './dto/actualizar-datos.dto.js';
import { EliminarCuentaDto } from './dto/eliminar-cuenta.dto.js';
import { CambiarContrasenaDto } from './dto/cambiar-contrasena.dto.js';

@Controller('auth')
export class CuentaController {
  constructor(private readonly cuentaService: CuentaService) {}

  private comprobarOrigen(request: Request) {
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

  private obtenerToken(request: Request) {
    const cookies = request.cookies as
      | Record<string, unknown>
      | undefined;

    const token = cookies?.tradiciones_access;

    if (typeof token !== 'string' || !token) {
      throw new UnauthorizedException('Debes iniciar sesión.');
    }

    return token;
  }

  private borrarCookie(response: Response) {
    response.clearCookie('tradiciones_access', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
  }

  @Put('datos')
  @Header('Cache-Control', 'no-store')
  actualizarDatos(
    @Body() datos: ActualizarDatosDto,
    @Req() request: Request,
  ) {
    this.comprobarOrigen(request);

    return this.cuentaService.actualizarDatos(
      this.obtenerToken(request),
      datos,
    );
  }

  @Put('contrasena')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async cambiarContrasena(
    @Body() datos: CambiarContrasenaDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.comprobarOrigen(request);

    const resultado = await this.cuentaService.cambiarContrasena(
      this.obtenerToken(request),
      datos,
    );

    this.borrarCookie(response);

    return resultado;
  }

  @Delete('cuenta')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async eliminarCuenta(
    @Body() datos: EliminarCuentaDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.comprobarOrigen(request);

    const resultado = await this.cuentaService.eliminarCuenta(
      this.obtenerToken(request),
      datos,
    );

    this.borrarCookie(response);

    return resultado;
  }
}