import { Injectable, Logger } from '@nestjs/common';
import type { ChampRegistre } from '../notation/types.js';

export type ReponseRegistre =
  | { etat: 'trouve'; valeurs: Record<ChampRegistre, number | null> }
  | { etat: 'absent' }
  | { etat: 'panne' };

const DELAI_MS = 2000;

const EFFECTIF_MAX = 2_147_483_647;

const estEntierOuNull = (v: unknown): v is number | null => v === null || Number.isSafeInteger(v);
const estEffectif = (v: unknown): v is number | null =>
  estEntierOuNull(v) && (v === null || (v >= 0 && v <= EFFECTIF_MAX));

@Injectable()
export class RegistreClient {
  private readonly logger = new Logger(RegistreClient.name);
  private readonly base: string;

  constructor() {
    const base = process.env.REGISTRE_URL;
    if (!base) throw new Error("La variable d'environnement REGISTRE_URL est obligatoire");
    this.base = base;
  }

  /**
   * Ne lève jamais d'exception : délai dépassé, connexion refusée, erreur HTTP ou réponse
   * illisible sont tous une panne, que l'appelant traite comme un résultat normal.
   */
  async consulter(siren: string): Promise<ReponseRegistre> {
    try {
      const reponse = await fetch(`${this.base}/registre/${siren}`, {
        signal: AbortSignal.timeout(DELAI_MS),
      });
      if (reponse.status === 404) return { etat: 'absent' };
      if (!reponse.ok) throw new Error(`statut HTTP ${reponse.status}`);

      const { effectif, resultat_net } = (await reponse.json()) as Record<string, unknown>;
      if (!estEffectif(effectif) || !estEntierOuNull(resultat_net)) {
        throw new Error('réponse inattendue');
      }
      return { etat: 'trouve', valeurs: { effectif, resultat_net } };
    } catch (e) {
      this.logger.warn(
        `Registre indisponible pour ${siren} : ${e instanceof Error ? e.message : e}`,
      );
      return { etat: 'panne' };
    }
  }
}
