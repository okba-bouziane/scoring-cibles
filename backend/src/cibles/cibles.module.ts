import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Calcul } from '../notation/calcul.entity.js';
import { RegistreClient } from '../registre/registre.client.js';
import { CalculsService } from './calculs.service.js';
import { Cible } from './cible.entity.js';
import { CiblesController } from './cibles.controller.js';
import { CiblesService } from './cibles.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Cible, Calcul])],
  controllers: [CiblesController],
  providers: [CiblesService, CalculsService, RegistreClient],
})
export class CiblesModule {}
