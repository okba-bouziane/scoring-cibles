import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import type { ChampNote, Parametre, Regle } from './types.js';

@Entity('parametre_notation')
export class ParametreNotation implements Parametre {
  @PrimaryColumn({ type: 'text' })
  cle: ChampNote;

  @Column({ type: 'text' })
  libelle: string;

  @Column({ type: 'double precision' })
  poids: number;

  @Column({ type: 'jsonb' })
  regle: Regle;

  @Column({ type: 'int' })
  ordre: number;

  @UpdateDateColumn({ name: 'modifie_le', type: 'timestamptz' })
  modifieLe: Date;
}
