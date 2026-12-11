import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { CritereNote, Entrees, Parametre } from './types.js';

/** Photographie d'un calcul. Une ligne n'est jamais modifiée : recalculer en ajoute une. */
@Entity('calcul')
export class Calcul {
  @PrimaryGeneratedColumn('identity', { type: 'int' })
  id: number;

  @Column({ type: 'text' })
  siren: string;

  @Column({ type: 'double precision', nullable: true })
  score: number | null;

  @Column({ type: 'double precision' })
  completude: number;

  @Column({ type: 'jsonb' })
  entrees: Entrees;

  @Column({ type: 'jsonb' })
  parametres: Parametre[];

  @Column({ type: 'jsonb' })
  criteres: CritereNote[];

  @CreateDateColumn({ name: 'cree_le', type: 'timestamptz' })
  creeLe: Date;
}
