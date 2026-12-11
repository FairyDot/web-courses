import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { PrismaExceptionFilter } from './common/prisma-exception.filter.js';
import { trustExtraCertificates } from './common/extra-ca.js';

async function bootstrap() {
  trustExtraCertificates();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Бэкенд стоит за nginx: доверяем одному прокси, чтобы req.ip был IP
  // пользователя, а не nginx. По нему считаются лимиты запросов.
  app.set('trust proxy', 1);
  app.use(cookieParser());
  app.useGlobalFilters(new PrismaExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
