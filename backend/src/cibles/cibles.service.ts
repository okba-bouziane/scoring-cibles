import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import type { Calcul } from '../notation/calcul.entity.js';
import { resumer } from '../notation/moteur.js';
import { CHAMPS_NOTES, type Provenance } from '../notation/types.js';
import { CalculsService } from './calculs.service.js';
import { Cible } from './cible.entity.js';
import { CsvInvalide, lireCsv, type LigneCible } from './lecture-csv.js';

@Injectable()
export class CiblesService implements OnApplicationBootstrap {
  private readonly logger = new Logger(CiblesService.name);

  constructor(
    @InjectRepository(Cible) private readonly cibles: Repository<Cible>,
    private readonly calculs: CalculsService,
  ) {}

  /** Charge le jeu de données fourni au premier démarrage, quand la base est vide. */
  async onApplicationBootstrap() {
    const chemin = process.env.CSV_INITIAL;
    if (!chemin || (await this.cibles.count()) > 0) return;
    const { importees } = await this.importer(await readFile(chemin));
    this.logger.log(`${importees} cibles importées depuis ${chemin}`);
  }

  /**
   * Importe toutes les lignes retenues ou aucune : une ligne invalide annule l'ensemble.
   * Avec une entité, les lignes des autres entités sont ignorées et comptées.
   */
  async importer(contenu: Buffer, entite?: string) {
    const toutes = this.lire(contenu);
    const lignes = entite === undefined ? toutes : toutes.filter((l) => l.entite === entite);

    return this.cibles.manager.transaction(async (manager) => {
      const connues = await manager.find(Cible, {
        where: { siren: In(lignes.map((l) => l.siren)) },
        lock: { mode: 'pessimistic_write' },
      });
      const parSiren = new Map(connues.map((c) => [c.siren, c]));
      const provenance: Provenance = { origine: 'csv', date: new Date().toISOString() };

      const cibles = lignes.map((ligne) => {
        const connue = parSiren.get(ligne.siren);
        // Sans ce contrôle, un import suffirait pour s'approprier la cible d'une autre entité.
        if (connue && connue.entite !== ligne.entite) {
          throw new ForbiddenException(`La cible ${ligne.siren} appartient à une autre entité`);
        }
        const cible = Object.assign(connue ?? new Cible(), ligne);
        cible.provenances = Object.fromEntries(
          CHAMPS_NOTES.filter((champ) => ligne[champ] !== null).map((champ) => [champ, provenance]),
        );
        return cible;
      });
      await manager.save(cibles, { chunk: 500 });
      await this.calculs.calculer(cibles, manager);

      return {
        importees: cibles.length,
        creees: cibles.length - connues.length,
        mises_a_jour: connues.length,
        ignorees: toutes.length - lignes.length,
      };
    });
  }

  async lister(entite: string) {
    const cibles = await this.cibles.findBy({ entite });
    const calculs = await this.calculs.derniers(cibles.map((c) => c.siren));
    return cibles.map((cible) => resumerCible(cible, calculs.get(cible.siren))).sort(parScore);
  }

  async detailler(siren: string, entite: string) {
    const cible = await this.trouver(siren, entite);
    const calcul = (await this.calculs.derniers([siren])).get(siren);
    return { ...resumerCible(cible, calcul), criteres: calcul?.criteres ?? [] };
  }

  async recalculer(siren: string, entite: string) {
    await this.calculs.calculer([await this.trouver(siren, entite)]);
    return this.detailler(siren, entite);
  }

  async recalculerTout(entite: string) {
    await this.calculs.calculer(await this.cibles.findBy({ entite }));
    return this.lister(entite);
  }

  async historique(siren: string, entite: string) {
    await this.trouver(siren, entite);
    return this.calculs.historique(siren);
  }

  async rejouer(siren: string, calculId: number, entite: string) {
    await this.trouver(siren, entite);
    return this.calculs.rejouer(siren, calculId);
  }

  /** Point de passage obligé pour accéder à une cible : c'est ici que l'entité est contrôlée. */
  private async trouver(siren: string, entite: string): Promise<Cible> {
    const cible = await this.cibles.findOneBy({ siren });
    if (!cible) throw new NotFoundException(`Cible ${siren} introuvable`);
    if (cible.entite !== entite) {
      throw new ForbiddenException(`La cible ${siren} appartient à une autre entité`);
    }
    return cible;
  }

  private lire(contenu: Buffer): LigneCible[] {
    try {
      return lireCsv(contenu);
    } catch (e) {
      if (e instanceof CsvInvalide) {
        throw new BadRequestException({ message: e.message, erreurs: e.erreurs });
      }
      throw e;
    }
  }
}

function resumerCible({ siren, nom, entite }: Cible, calcul?: Calcul) {
  const score = calcul?.score ?? null;
  const completude = calcul?.completude ?? 0;
  return {
    siren,
    nom,
    entite,
    score,
    completude,
    resume: resumer({ score, completude }),
    calculId: calcul?.id ?? null,
    calculeLe: calcul?.creeLe ?? null,
  };
}

type CibleResumee = ReturnType<typeof resumerCible>;

/** Meilleur score d'abord ; à égalité, le plus complet ; les cibles sans score à la fin. */
function parScore(a: CibleResumee, b: CibleResumee): number {
  return (
    (b.score ?? -1) - (a.score ?? -1) ||
    b.completude - a.completude ||
    a.nom.localeCompare(b.nom, 'fr')
  );
}
