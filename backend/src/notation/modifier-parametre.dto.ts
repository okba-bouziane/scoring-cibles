import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsObject, Max, Min, ValidateIf } from 'class-validator';

export class ModifierParametreDto {
  @ApiPropertyOptional({ minimum: 0, maximum: 1000, example: 40 })
  // ValidateIf plutôt que IsOptional, qui laisserait passer null.
  @ValidateIf((dto: ModifierParametreDto) => dto.poids !== undefined)
  @IsNumber()
  @Min(0)
  @Max(1000)
  poids?: number;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: true,
    description:
      'Nombres : intervalle (min, max) ou superieur (seuil). Textes : prefixe ou valeur (valeurs).',
    example: { type: 'prefixe', valeurs: ['62', '63'] },
  })
  @ValidateIf((dto: ModifierParametreDto) => dto.regle !== undefined)
  @IsObject()
  regle?: Record<string, unknown>;
}
