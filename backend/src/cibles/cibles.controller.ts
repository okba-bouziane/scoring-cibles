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
import { CiblesService } from './cibles.service.js';

const TAILLE_MAX = 5 * 1024 * 1024;

@Controller('cibles')
export class CiblesController {
  constructor(private readonly cibles: CiblesService) {}

  @Get()
  lister() {
    return this.cibles.lister();
  }

  @Post('import')
  @UseInterceptors(FileInterceptor('fichier', { limits: { fileSize: TAILLE_MAX } }))
  importer(@UploadedFile() fichier?: Express.Multer.File) {
    if (!fichier) throw new BadRequestException('Envoyez le CSV dans le champ « fichier »');
    return this.cibles.importer(fichier.buffer);
  }

  @Post('recalcul')
  @HttpCode(200)
  recalculerTout() {
    return this.cibles.recalculerTout();
  }

  @Get(':siren')
  detailler(@Param('siren') siren: string) {
    return this.cibles.detailler(siren);
  }

  @Post(':siren/recalcul')
  @HttpCode(200)
  recalculer(@Param('siren') siren: string) {
    return this.cibles.recalculer(siren);
  }

  @Get(':siren/calculs')
  historique(@Param('siren') siren: string) {
    return this.cibles.historique(siren);
  }

  @Post(':siren/calculs/:id/rejeu')
  @HttpCode(200)
  rejouer(@Param('siren') siren: string, @Param('id', ParseIntPipe) id: number) {
    return this.cibles.rejouer(siren, id);
  }
}
