import {
  Body,
  Controller,
  ForbiddenException,
  Header,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { RecuperacionContrasenaService } from './recuperacion-contrasena.service.js';
import { SolicitarRecuperacionDto } from './dto/solicitar-recuperacion.dto.js';
import { RestablecerContrasenaDto } from './dto/restablecer-contrasena.dto.js';

type Contador = {
  intentos: number;
  venceEn: number;
};

@Controller('auth/contrasena')
export class RecuperacionContrasenaController {
  private readonly contadores = new Map<string, Contador>();

  constructor(
    private readonly recuperacionService: RecuperacionContrasenaService,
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

  private limitar(
    request: Request,
    operacion: string,
    maximo: number,
  ): void {
    const ahora = Date.now();
    const ventanaMs = 10 * 60 * 1000;

    // Eliminamos entradas vencidas para limitar el uso de memoria.
    for (const [clave, contador] of this.contadores) {
      if (contador.venceEn <= ahora) {
        this.contadores.delete(clave);
      }
    }

    const ip =
      request.ip ??
      request.socket.remoteAddress ??
      'desconocida';

    const clave = `${operacion}:${ip}`;
    const contador = this.contadores.get(clave);

    if (contador) {
      if (contador.intentos >= maximo) {
        const segundos = Math.max(
          1,
          Math.ceil((contador.venceEn - ahora) / 1000),
        );

        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            message:
              'Has realizado varios intentos. Espera antes de volver a intentarlo.',
            reintentarEnSegundos: segundos,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      contador.intentos += 1;
      return;
    }

    if (this.contadores.size >= 10000) {
      throw new HttpException(
        'El servicio está ocupado. Intenta más tarde.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    this.contadores.set(clave, {
      intentos: 1,
      venceEn: ahora + ventanaMs,
    });
  }

  @Post('solicitar')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  solicitar(
    @Body() datos: SolicitarRecuperacionDto,
    @Req() request: Request,
  ) {
    this.comprobarOrigen(request);
    this.limitar(request, 'solicitar', 5);

    return this.recuperacionService.solicitar(datos.correo);
  }

  @Post('restablecer')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async restablecer(
    @Body() datos: RestablecerContrasenaDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.comprobarOrigen(request);
    this.limitar(request, 'restablecer', 20);

    const resultado = await this.recuperacionService.restablecer(
      datos.token,
      datos.contrasena,
    );

    response.clearCookie('tradiciones_access', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    return resultado;
  }
}