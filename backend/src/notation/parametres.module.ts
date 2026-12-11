import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ParametreNotation } from './parametre.entity.js';
import { ParametresController } from './parametres.controller.js';
import { ParametresService } from './parametres.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([ParametreNotation])],
  controllers: [ParametresController],
  providers: [ParametresService],
})
export class ParametresModule {}
