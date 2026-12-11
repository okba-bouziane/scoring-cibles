import { isDeepStrictEqual } from 'node:util';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, type EntityManager } from 'typeorm';
import { Calcul } from '../notation/calcul.entity.js';
import { noter } from '../notation/moteur.js';
import { ParametreNotation } from '../notation/parametre.entity.js';
import type { Parametre } from '../notation/types.js';
import { versEntrees, type Cible } from './cible.entity.js';

@Injectable()
export class CalculsService {
  constructor(@InjectRepository(Calcul) private readonly calculs: Repository<Calcul>) {}

  /** Note les cibles avec les paramètres en vigueur et enregistre un calcul pour chacune. */
  async calculer(
    cibles: Cible[],
    manager: EntityManager = this.calculs.manager,
  ): Promise<Calcul[]> {
    const parametres = await this.parametresEnVigueur(manager);
    const calculs = cibles.map((cible) => {
      const entrees = versEntrees(cible);
      return manager.create(Calcul, {
        siren: cible.siren,
        entrees,
        parametres,
        ...noter(entrees, parametres),
      });
    });
    return manager.save(calculs, { chunk: 500 });
  }

  /** La grille telle qu'elle est enregistrée dans chaque calcul. */
  async parametresEnVigueur(manager: EntityManager = this.calculs.manager): Promise<Parametre[]> {
    const enVigueur = await manager.find(ParametreNotation, { order: { ordre: 'ASC' } });
    return enVigueur.map(({ cle, libelle, poids, regle }) => ({ cle, libelle, poids, regle }));
  }

  /** Dernier calcul de chaque cible, indexé par siren. */
  async derniers(sirens: string[]): Promise<Map<string, Calcul>> {
    if (sirens.length === 0) return new Map();
    const calculs = await this.calculs
      .createQueryBuilder('calcul')
      .distinctOn(['calcul.siren'])
      .where({ siren: In(sirens) })
      .orderBy('calcul.siren')
      .addOrderBy('calcul.id', 'DESC')
      .getMany();
    return new Map(calculs.map((c) => [c.siren, c]));
  }

  historique(siren: string): Promise<Calcul[]> {
    return this.calculs.find({ where: { siren }, order: { id: 'DESC' } });
  }

  /** Refait un calcul à partir de ce qu'il a enregistré, sans lire les données actuelles. */
  async rejouer(siren: string, id: number) {
    const calcul = await this.calculs.findOneBy({ id, siren });
    if (!calcul) throw new NotFoundException(`Calcul ${id} introuvable pour la cible ${siren}`);

    const { score, completude, criteres } = calcul;
    const rejoue = noter(calcul.entrees, calcul.parametres);
    return {
      id,
      identique: isDeepStrictEqual(rejoue, { score, completude, criteres }),
      enregistre: { score, completude, criteres },
      rejoue,
    };
  }
}
