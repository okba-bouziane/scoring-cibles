import {
  applyDecorators,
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
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { EntiteCourante } from '../acces/jeton.guard.js';
import { CalculDto, RejeuDto } from '../notation/reponses.dto.js';
import { CiblesService } from './cibles.service.js';
import { BilanImportDto, CibleDetailDto, CibleDto, CibleEnrichieDto } from './reponses.dto.js';

const TAILLE_MAX = 5 * 1024 * 1024;

/** Réponses d'erreur communes aux routes qui visent une cible précise. */
const AccesCible = () =>
  applyDecorators(
    ApiForbiddenResponse({ description: 'La cible appartient à une autre entité' }),
    ApiNotFoundResponse({ description: 'Cible ou calcul introuvable' }),
  );

@ApiTags('Cibles')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Jeton absent ou inconnu' })
@Controller('cibles')
export class CiblesController {
  constructor(private readonly cibles: CiblesService) {}

  @ApiOperation({ summary: 'Lister les cibles de son entité, triées par score' })
  @ApiOkResponse({ type: [CibleDto] })
  @Get()
  lister(@EntiteCourante() entite: string) {
    return this.cibles.lister(entite);
  }

  @ApiOperation({ summary: 'Importer un CSV et noter ses cibles' })
  @ApiCreatedResponse({ type: BilanImportDto })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['fichier'],
      properties: { fichier: { type: 'string', format: 'binary' } },
    },
  })
  @ApiBadRequestResponse({ description: 'Fichier invalide : rien n’est importé' })
  @ApiForbiddenResponse({ description: 'Une cible du fichier appartient déjà à une autre entité' })
  @Post('import')
  @UseInterceptors(FileInterceptor('fichier', { limits: { fileSize: TAILLE_MAX } }))
  importer(@EntiteCourante() entite: string, @UploadedFile() fichier?: Express.Multer.File) {
    if (!fichier) throw new BadRequestException('Envoyez le CSV dans le champ « fichier »');
    return this.cibles.importer(fichier.buffer, entite);
  }

  @ApiOperation({ summary: 'Recalculer toutes les cibles de son entité' })
  @ApiOkResponse({ type: [CibleDto] })
  @Post('recalcul')
  @HttpCode(200)
  recalculerTout(@EntiteCourante() entite: string) {
    return this.cibles.recalculerTout(entite);
  }

  @ApiOperation({ summary: 'Détailler une cible, critère par critère' })
  @ApiOkResponse({ type: CibleDetailDto })
  @AccesCible()
  @Get(':siren')
  detailler(@Param('siren') siren: string, @EntiteCourante() entite: string) {
    return this.cibles.detailler(siren, entite);
  }

  @ApiOperation({ summary: 'Recalculer une cible avec les paramètres en vigueur' })
  @ApiOkResponse({ type: CibleDetailDto })
  @AccesCible()
  @Post(':siren/recalcul')
  @HttpCode(200)
  recalculer(@Param('siren') siren: string, @EntiteCourante() entite: string) {
    return this.cibles.recalculer(siren, entite);
  }

  @ApiOperation({ summary: 'Compléter les données vides depuis le registre, puis recalculer' })
  @ApiOkResponse({ type: CibleEnrichieDto })
  @AccesCible()
  @Post(':siren/enrichissement')
  @HttpCode(200)
  enrichir(@Param('siren') siren: string, @EntiteCourante() entite: string) {
    return this.cibles.enrichir(siren, entite);
  }

  @ApiOperation({ summary: 'Historique des calculs, du plus récent au plus ancien' })
  @ApiOkResponse({ type: [CalculDto] })
  @AccesCible()
  @Get(':siren/calculs')
  historique(@Param('siren') siren: string, @EntiteCourante() entite: string) {
    return this.cibles.historique(siren, entite);
  }

  @ApiOperation({ summary: 'Rejouer un calcul avec ses entrées et paramètres d’origine' })
  @ApiOkResponse({ type: RejeuDto })
  @AccesCible()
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
