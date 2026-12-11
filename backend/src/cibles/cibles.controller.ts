import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { EntiteCourante } from '../acces/jeton.guard.js';
import { CiblesService } from './cibles.service.js';

const TAILLE_MAX = 5 * 1024 * 1024;

@Controller('cibles')
export class CiblesController {
  constructor(private readonly cibles: CiblesService) {}

  @Get()
  lister(@EntiteCourante() entite: string) {
    return this.cibles.lister(entite);
  }

  @Post('import')
  @UseInterceptors(FileInterceptor('fichier', { limits: { fileSize: TAILLE_MAX } }))
  importer(@EntiteCourante() entite: string, @UploadedFile() fichier?: Express.Multer.File) {
    if (!fichier) throw new BadRequestException('Envoyez le CSV dans le champ « fichier »');
    return this.cibles.importer(fichier.buffer, entite);
  }

  @Post('recalcul')
  @HttpCode(200)
  recalculerTout(@EntiteCourante() entite: string) {
    return this.cibles.recalculerTout(entite);
  }

  @Get(':siren')
  detailler(@Param('siren') siren: string, @EntiteCourante() entite: string) {
    return this.cibles.detailler(siren, entite);
  }

  @Post(':siren/recalcul')
  @HttpCode(200)
  recalculer(@Param('siren') siren: string, @EntiteCourante() entite: string) {
    return this.cibles.recalculer(siren, entite);
  }

  @Post(':siren/enrichissement')
  @HttpCode(200)
  enrichir(@Param('siren') siren: string, @EntiteCourante() entite: string) {
    return this.cibles.enrichir(siren, entite);
  }

  @Get(':siren/calculs')
  historique(@Param('siren') siren: string, @EntiteCourante() entite: string) {
    return this.cibles.historique(siren, entite);
  }

  @Post(':siren/calculs/:id/rejeu')
  @HttpCode(200)
  rejouer(
    @Param('siren') siren: string,
    @Param('id', ParseIntPipe) id: number,
    @EntiteCourante() entite: string,
  ) {
    return this.cibles.rejouer(siren, id, entite);
  }
}
