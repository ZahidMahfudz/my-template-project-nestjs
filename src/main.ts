// src/main.ts

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';

import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';

import { ValidationPipe } from '@nestjs/common';
import { AllExceptionFilter } from './common/error.filter';

import type { Logger } from 'winston';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  // ======================
  // WINSTON LOGGER
  // ======================
  const logger = app.get<Logger>(WINSTON_MODULE_NEST_PROVIDER);
  app.useLogger(logger);

  // ======================
  // SECURITY MIDDLEWARES
  // ======================
  app.use(helmet());
  app.use(cookieParser('your-secret-key'));

  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      max: 100,
      message: 'Too many requests from this IP, please try again later.',
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  // ======================
  // CORS CONFIG
  // ======================
  app.enableCors({
    origin: 'http://localhost:3000',
    credentials: true,
  });

  // ======================
  // VALIDATION PIPE
  // ======================
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // ======================
  // GLOBAL ERROR FILTER
  // ======================
  app.useGlobalFilters(new AllExceptionFilter(logger));

  await app.listen(process.env.PORT ?? 3000);

  logger.log({
    level: 'info',
    message: `🚀 Server running at http://localhost:${process.env.PORT ?? 3000}`,
  });
}

void bootstrap();
