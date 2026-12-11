import { ApiProperty } from '@nestjs/swagger';
import { CritereDto } from '../notation/reponses.dto.js';

export class CibleDto {
  @ApiProperty({ example: '444444444' })
  siren: string;

  @ApiProperty({ example: 'Delta Info' })
  nom: string;

  @ApiProperty({ example: 'Horus' })
  entite: string;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 100,
    description: "Non arrondi ; null si aucun critère n'est connu",
  })
  score: number | null;

  @ApiProperty({ example: 70 })
  completude: number;

  @ApiProperty({ description: 'Vrai si des critères manquent à cause d’une panne du registre' })
  incomplet: boolean;

  @ApiProperty({ example: '100 % calculé sur 70 % des critères' })
  resume: string;

  @ApiProperty({ type: Number, nullable: true, description: 'Calcul dont vient ce score' })
  calculId: number | null;

  @ApiProperty({ type: Date, nullable: true })
  calculeLe: Date | null;
}

export class CibleDetailDto extends CibleDto {
  @ApiProperty({ type: [CritereDto] })
  criteres: CritereDto[];
}

const ETATS_REGISTRE = ['trouve', 'absent', 'panne', 'non_sollicite'] as const;

export class CibleEnrichieDto extends CibleDetailDto {
  @ApiProperty({
    enum: ETATS_REGISTRE,
    description: '`non_sollicite` : aucune donnée à compléter, le registre n’a pas été appelé',
  })
  registre: (typeof ETATS_REGISTRE)[number];
}

export class BilanImportDto {
  @ApiProperty()
  importees: number;

  @ApiProperty()
  creees: number;

  @ApiProperty()
  mises_a_jour: number;

  @ApiProperty({ description: "Lignes d'une autre entité, non importées" })
  ignorees: number;
}
