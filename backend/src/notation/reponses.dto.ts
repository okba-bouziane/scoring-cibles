import { ApiProperty } from '@nestjs/swagger';
import { CHAMPS_NOTES, type ChampNote, type Origine, type Regle, type Statut } from './types.js';

const STATUTS: Statut[] = ['correspond', 'ne_correspond_pas', 'inconnu', 'indisponible'];
const ORIGINES: Origine[] = ['csv', 'registre'];
const VALEUR = { oneOf: [{ type: 'number' }, { type: 'string' }], nullable: true };

export class CritereDto {
  @ApiProperty({ enum: CHAMPS_NOTES })
  cle: ChampNote;

  @ApiProperty({ example: 'Effectif' })
  libelle: string;

  @ApiProperty({ example: 20 })
  poids: number;

  @ApiProperty({ ...VALEUR, example: 18 })
  valeur: number | string | null;

  @ApiProperty({ enum: STATUTS })
  statut: Statut;

  @ApiProperty({ enum: ORIGINES, nullable: true })
  origine: Origine | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  date: string | null;
}

export class ResultatDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    example: 58.333333333333336,
    description: "Non arrondi ; null si aucun critère n'est connu",
  })
  score: number | null;

  @ApiProperty({ example: 60 })
  completude: number;

  @ApiProperty({ type: [CritereDto] })
  criteres: CritereDto[];
}

export class ParametreDto {
  @ApiProperty({ enum: CHAMPS_NOTES })
  cle: ChampNote;

  @ApiProperty({ example: 'Code NAF' })
  libelle: string;

  @ApiProperty({ example: 25 })
  poids: number;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    example: { type: 'prefixe', valeurs: ['62', '63'] },
  })
  regle: Regle;
}

export class CalculDto extends ResultatDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ example: '222222222' })
  siren: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: 'Valeurs utilisées, par critère, avec leur origine et leur date',
  })
  entrees: object;

  @ApiProperty({ type: [ParametreDto], description: 'Paramètres en vigueur lors du calcul' })
  parametres: ParametreDto[];

  @ApiProperty()
  creeLe: Date;
}

export class RejeuDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ description: 'Vrai si le rejeu redonne exactement le résultat enregistré' })
  identique: boolean;

  @ApiProperty({ type: ResultatDto })
  enregistre: ResultatDto;

  @ApiProperty({ type: ResultatDto })
  rejoue: ResultatDto;
}
