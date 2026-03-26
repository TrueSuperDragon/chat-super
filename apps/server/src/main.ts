import cookieParser from 'cookie-parser';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import express from 'express';
import { AppModule } from './app.module.js';
import { getStaticUploadHeaders } from './modules/uploads/upload-policy.js';

const resolveServerRoot = (): string => {
  const currentFilePath = fileURLToPath(import.meta.url);
  const normalizedPath = path.normalize(currentFilePath);
  const distSourceMarker = `${path.sep}dist${path.sep}src${path.sep}`;
  const sourceMarker = `${path.sep}src${path.sep}`;

  const distSourceIndex = normalizedPath.indexOf(distSourceMarker);
  if (distSourceIndex >= 0) {
    return normalizedPath.slice(0, distSourceIndex);
  }

  const sourceIndex = normalizedPath.indexOf(sourceMarker);
  if (sourceIndex >= 0) {
    return normalizedPath.slice(0, sourceIndex);
  }

  return path.dirname(normalizedPath);
};

const resolveServerPath = (targetPath: string): string => {
  if (path.isAbsolute(targetPath)) {
    return targetPath;
  }

  return path.resolve(resolveServerRoot(), targetPath);
};

const bootstrap = async (): Promise<void> => {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 3000);
  const corsOrigin = configService.get<string>('CORS_ORIGIN', 'http://localhost:5173');
  const uploadDir = configService.get<string>('UPLOAD_DIR', 'uploads');

  app.use(cookieParser());
  app.use(
    '/uploads',
    express.static(resolveServerPath(uploadDir), {
      index: false,
      setHeaders: (response, absoluteFilePath) => {
        const headers = getStaticUploadHeaders(absoluteFilePath);
        Object.entries(headers).forEach(([headerName, headerValue]) => {
          response.setHeader(headerName, headerValue);
        });
      },
    }),
  );
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.enableCors({
    origin: corsOrigin,
    credentials: true,
  });

  await app.listen(port);
};

void bootstrap();
