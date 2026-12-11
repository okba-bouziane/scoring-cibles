import { documenterApi } from './documentation.js';
import { ValidationPipe, type INestApplication } from '@nestjs/common';

/** Réglages communs au serveur et aux tests de bout en bout. */
export function configurerApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.enableShutdownHooks();
  documenterApi(app);
}
