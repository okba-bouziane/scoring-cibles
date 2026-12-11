import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { ModifierParametreDto } from './modifier-parametre.dto.js';
import { ParametreNotation } from './parametre.entity.js';
import { lireRegle } from './regle.js';
import type { ChampNote } from './types.js';

@Injectable()
export class ParametresService {
  constructor(
    @InjectRepository(ParametreNotation)
    private readonly parametres: Repository<ParametreNotation>,
  ) {}

  lister(): Promise<ParametreNotation[]> {
    return this.parametres.find({ order: { ordre: 'ASC' } });
  }

  async modifier(cle: string, { poids, regle }: ModifierParametreDto): Promise<ParametreNotation> {
    if (poids === undefined && regle === undefined) {
      throw new BadRequestException('Indiquez un poids, une règle, ou les deux');
    }
    const parametre = await this.parametres.findOneBy({ cle: cle as ChampNote });
    if (!parametre) throw new NotFoundException(`Critère inconnu : ${cle}`);

    if (poids !== undefined) parametre.poids = poids;
    if (regle !== undefined) {
      const lue = lireRegle(parametre.cle, regle);
      if ('erreur' in lue) throw new BadRequestException(lue.erreur);
      parametre.regle = lue;
    }
    return this.parametres.save(parametre);
  }
}
