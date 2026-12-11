import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import type { Calcul } from '../notation/calcul.entity.js';
import { estIncomplet, resumer } from '../notation/moteur.js';
import {
  CHAMPS_NOTES,
  CHAMPS_REGISTRE,
  type CritereNote,
  type Parametre,
} from '../notation/types.js';
import { RegistreClient } from '../registre/registre.client.js';
import { CalculsService } from './calculs.service.js';
import { Cible } from './cible.entity.js';
import { CsvInvalide, lireCsv, type LigneCible } from './lecture-csv.js';

@Injectable()
export class CiblesService implements OnApplicationBootstrap {
  private readonly logger = new Logger(CiblesService.name);

  constructor(
    @InjectRepository(Cible) private readonly cibles: Repository<Cible>,
    private readonly calculs: CalculsService,
    private readonly registre: RegistreClient,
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
      const date = new Date().toISOString();

      const cibles = lignes.map((ligne) => {
        const connue = parSiren.get(ligne.siren);
        // Sans ce contrôle, un import suffirait pour s'approprier la cible d'une autre entité.
        if (connue && connue.entite !== ligne.entite) {
          throw new ForbiddenException(`La cible ${ligne.siren} appartient à une autre entité`);
        }
        const cible = connue ?? nouvelleCible();
        appliquerCsv(cible, ligne, date);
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
    const grille = await this.calculs.parametresEnVigueur();
    return cibles
      .map((cible) => resumerCible(cible, grille, calculs.get(cible.siren)))
      .sort(parScore);
  }

  async detailler(siren: string, entite: string) {
    const cible = await this.trouver(siren, entite);
    const calcul = (await this.calculs.derniers([siren])).get(siren);
    return resumerCible(cible, await this.calculs.parametresEnVigueur(), calcul);
  }

  async recalculer(siren: string, entite: string) {
    await this.calculs.calculer([await this.trouver(siren, entite)]);
    return this.detailler(siren, entite);
  }

  async recalculerTout(entite: string) {
    await this.calculs.calculer(await this.cibles.findBy({ entite }));
    return this.lister(entite);
  }

  /**
   * Complète les données vides depuis le registre, puis recalcule. Une panne n'est pas une
   * erreur : les champs concernés sont marqués indisponibles et la réponse reste un succès.
   */
  async enrichir(siren: string, entite: string) {
    const avant = await this.trouver(siren, entite);
    if (champsVides(avant).length === 0) {
      return { ...(await this.detailler(siren, entite)), registre: 'non_sollicite' as const };
    }

    // L'appel réseau se fait hors transaction, pour ne pas garder de verrou pendant l'attente.
    const reponse = await this.registre.consulter(siren);
    const date = new Date().toISOString();

    await this.cibles.manager.transaction(async (manager) => {
      // Relue sous verrou : un import a pu remplir un champ pendant l'appel.
      const cible = await manager.findOneOrFail(Cible, {
        where: { siren },
        lock: { mode: 'pessimistic_write' },
      });
      const vides = champsVides(cible);
      cible.indisponibles = reponse.etat === 'panne' ? vides : [];
      if (reponse.etat === 'trouve') {
        for (const champ of vides) {
          const valeur = reponse.valeurs[champ];
          if (valeur === null) continue;
          cible[champ] = valeur;
          cible.provenances = { ...cible.provenances, [champ]: { origine: 'registre', date } };
        }
      }
      await manager.save(cible);
      await this.calculs.calculer([cible], manager);
    });
    return { ...(await this.detailler(siren, entite)), registre: reponse.etat };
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

const champsVides = (cible: Cible) => CHAMPS_REGISTRE.filter((champ) => cible[champ] === null);

const nouvelleCible = () => Object.assign(new Cible(), { provenances: {}, indisponibles: [] });

/** Une cellule vide n'efface pas une valeur obtenue du registre. */
function appliquerCsv(cible: Cible, ligne: LigneCible, date: string): void {
  const provenances = { ...cible.provenances };
  const conservees: Partial<LigneCible> = {};
  for (const champ of CHAMPS_NOTES) {
    if (ligne[champ] !== null) {
      provenances[champ] = { origine: 'csv', date };
    } else if (provenances[champ]?.origine === 'registre') {
      Object.assign(conservees, { [champ]: cible[champ] });
    } else {
      delete provenances[champ];
    }
  }
  Object.assign(cible, ligne, conservees, { provenances });
  cible.indisponibles = cible.indisponibles.filter((champ) => cible[champ] === null);
}

function resumerCible({ siren, nom, entite }: Cible, grille: Parametre[], calcul?: Calcul) {
  const score = calcul?.score ?? null;
  const completude = calcul?.completude ?? 0;
  const criteres: CritereNote[] = calcul?.criteres ?? [];
  return {
    siren,
    nom,
    entite,
    score,
    completude,
    incomplet: estIncomplet(criteres),
    resume: resumer({ score, completude, criteres }),
    calculId: calcul?.id ?? null,
    calculeLe: calcul?.creeLe ?? null,
    perime: calcul !== undefined && !isDeepStrictEqual(calcul.parametres, grille),
    // La règle vient des paramètres du calcul : elle explique le statut même si la grille a changé.
    criteres: criteres.map((critere) => ({
      ...critere,
      regle: calcul?.parametres.find((p) => p.cle === critere.cle)?.regle ?? null,
    })),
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
