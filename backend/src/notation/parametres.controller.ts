import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ParametreDto } from './reponses.dto.js';
import { ModifierParametreDto } from './modifier-parametre.dto.js';
import { ParametresService } from './parametres.service.js';

@ApiTags('Paramètres de notation')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Jeton absent ou inconnu' })
@Controller('parametres')
export class ParametresController {
  constructor(private readonly parametres: ParametresService) {}

  @ApiOperation({ summary: 'Lister les poids et les règles en vigueur' })
  @ApiOkResponse({ type: [ParametreDto] })
  @Get()
  lister() {
    return this.parametres.lister();
  }

  @ApiOperation({ summary: 'Modifier un poids ou une règle, sans recalculer les scores' })
  @ApiOkResponse({ type: ParametreDto })
  @ApiBadRequestResponse({ description: 'Poids ou règle invalide' })
  @ApiNotFoundResponse({ description: 'Critère inexistant' })
  @Patch(':cle')
  modifier(@Param('cle') cle: string, @Body() dto: ModifierParametreDto) {
    return this.parametres.modifier(cle, dto);
  }
}
