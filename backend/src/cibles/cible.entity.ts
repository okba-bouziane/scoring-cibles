import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { CHAMPS_NOTES, type ChampNote, type Entrees, type Provenance } from '../notation/types.js';

/** PostgreSQL renvoie les bigint sous forme de texte ; nos montants tiennent dans un number. */
const montant = {
  to: (valeur: number | null) => valeur,
  from: (valeur: string | null) => (valeur === null ? null : Number(valeur)),
};

@Entity('cible')
export class Cible {
  @PrimaryColumn({ type: 'text' })
  siren: string;

  @Column({ type: 'text' })
  nom: string;

  @Column({ type: 'text' })
  entite: string;

  @Column({ type: 'bigint', nullable: true, transformer: montant })
  chiffre_affaires: number | null;

  @Column({ type: 'int', nullable: true })
  effectif: number | null;

  @Column({ type: 'text', nullable: true })
  naf: string | null;

  @Column({ type: 'text', nullable: true })
  region: string | null;

  @Column({ type: 'bigint', nullable: true, transformer: montant })
  resultat_net: number | null;

  /** Origine et date de chaque valeur connue, par champ. */
  @Column({ type: 'jsonb', default: {} })
  provenances: Partial<Record<ChampNote, Provenance>>;

  @CreateDateColumn({ name: 'cree_le', type: 'timestamptz' })
  creeLe: Date;

  @UpdateDateColumn({ name: 'modifie_le', type: 'timestamptz' })
  modifieLe: Date;
}

export function versEntrees(cible: Cible): Entrees {
  return Object.fromEntries(
    CHAMPS_NOTES.map((champ) => [
      champ,
      {
        valeur: cible[champ],
        origine: cible.provenances[champ]?.origine ?? null,
        date: cible.provenances[champ]?.date ?? null,
      },
    ]),
  ) as Entrees;
}
