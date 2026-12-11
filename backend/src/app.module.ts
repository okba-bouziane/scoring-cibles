import { Module } from '@nestjs/common';
import { BaseModule } from './base/base.module.js';
import { CiblesModule } from './cibles/cibles.module.js';
import { ParametresModule } from './notation/parametres.module.js';

@Module({ imports: [BaseModule, ParametresModule, CiblesModule] })
export class AppModule {}
