import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { ModifierParametreDto } from './modifier-parametre.dto.js';
import { ParametresService } from './parametres.service.js';

@Controller('parametres')
export class ParametresController {
  constructor(private readonly parametres: ParametresService) {}

  @Get()
  lister() {
    return this.parametres.lister();
  }

  @Patch(':cle')
  modifier(@Param('cle') cle: string, @Body() dto: ModifierParametreDto) {
    return this.parametres.modifier(cle, dto);
  }
}
