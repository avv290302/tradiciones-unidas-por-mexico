import 'dotenv/config';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { VerificacionCorreoController } from './verificacion-correo.controller.js';
import { VerificacionCorreoService } from './verificacion-correo.service.js';
import { RecuperacionContrasenaController } from './recuperacion-contrasena.controller.js';
import { RecuperacionContrasenaService } from './recuperacion-contrasena.service.js';

@Module({
  imports: [
    PrismaModule,
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;

        if (!secret || secret.length < 64) {
          throw new Error(
            'Configura JWT_SECRET en backend/.env con la clave aleatoria generada.',
          );
        }

        return {
          secret,
          signOptions: {
            algorithm: 'HS256',
            expiresIn: '15m',
            issuer: 'tradiciones-backend',
            audience: 'tradiciones-frontend',
          },
          verifyOptions: {
            algorithms: ['HS256'],
            issuer: 'tradiciones-backend',
            audience: 'tradiciones-frontend',
          },
        };
      },
    }),
  ],
  controllers: [
    AuthController,
    VerificacionCorreoController,
    RecuperacionContrasenaController,
  ],
  providers: [
    AuthService,
    VerificacionCorreoService,
    RecuperacionContrasenaService,
  ],
  exports: [AuthService],
})
export class AuthModule {}