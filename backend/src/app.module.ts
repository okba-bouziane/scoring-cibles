import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JetonGuard } from './acces/jeton.guard.js';
import { BaseModule } from './base/base.module.js';
import { CiblesModule } from './cibles/cibles.module.js';
import { ParametresModule } from './notation/parametres.module.js';

@Module({
  imports: [BaseModule, ParametresModule, CiblesModule],
  providers: [{ provide: APP_GUARD, useClass: JetonGuard }],
})
export class AppModule {}
