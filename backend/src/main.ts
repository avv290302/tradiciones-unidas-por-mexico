import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const frontendUrl =
    process.env.FRONTEND_URL ?? 'http://localhost:3000';

  if (
    process.env.NODE_ENV === 'production' &&
    !process.env.FRONTEND_URL
  ) {
    throw new Error(
      'Configura FRONTEND_URL con la dirección pública del frontend.',
    );
  }

  const puerto = Number(process.env.PORT ?? 3001);

  if (
    !Number.isInteger(puerto) ||
    puerto < 1 ||
    puerto > 65535
  ) {
    throw new Error('PORT debe ser un puerto válido.');
  }

  app.use(cookieParser());

  app.enableShutdownHooks();

  app.enableCors({
    origin: frontendUrl,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      validationError: {
        target: false,
        value: false,
      },
    }),
  );

  await app.listen(puerto, '0.0.0.0');
}

await bootstrap();