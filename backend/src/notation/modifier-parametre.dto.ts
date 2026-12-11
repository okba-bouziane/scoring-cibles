import { IsNumber, IsObject, Max, Min, ValidateIf } from 'class-validator';

export class ModifierParametreDto {
  // ValidateIf plutôt que IsOptional, qui laisserait passer null.
  @ValidateIf((dto: ModifierParametreDto) => dto.poids !== undefined)
  @IsNumber()
  @Min(0)
  @Max(1000)
  poids?: number;

  @ValidateIf((dto: ModifierParametreDto) => dto.regle !== undefined)
  @IsObject()
  regle?: Record<string, unknown>;
}
