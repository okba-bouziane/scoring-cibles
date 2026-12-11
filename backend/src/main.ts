import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configurerApp } from './configurer-app.js';

const app = await NestFactory.create(AppModule);
configurerApp(app);
await app.listen(process.env.PORT ?? 3001);
