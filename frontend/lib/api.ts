export type Statut = 'correspond' | 'ne_correspond_pas' | 'inconnu' | 'indisponible';
export type Origine = 'csv' | 'registre';
export type ChampNote = 'chiffre_affaires' | 'effectif' | 'naf' | 'region' | 'resultat_net';

export type Regle =
  | { type: 'intervalle'; min: number; max: number }
  | { type: 'superieur'; seuil: number }
  | { type: 'prefixe'; valeurs: string[] }
  | { type: 'valeur'; valeurs: string[] };

export interface Critere {
  cle: ChampNote;
  libelle: string;
  poids: number;
  valeur: number | string | null;
  statut: Statut;
  origine: Origine | null;
  date: string | null;
  regle: Regle | null;
}

export interface Cible {
  siren: string;
  nom: string;
  entite: string;
  score: number | null;
  completude: number;
  incomplet: boolean;
  resume: string;
  calculId: number | null;
  calculeLe: string | null;
  /** La grille a changé depuis ce calcul. */
  perime: boolean;
  criteres: Critere[];
}

export type EtatRegistre = 'trouve' | 'absent' | 'panne' | 'non_sollicite';

export interface Parametre {
  cle: ChampNote;
  libelle: string;
  poids: number;
  regle: Regle;
}

export interface Utilisateur {
  entite: string;
  jeton: string;
}

/** Les deux utilisateurs fictifs du backend. */
export const UTILISATEURS: Utilisateur[] = [
  { entite: 'Horus', jeton: 'jeton-horus' },
  { entite: 'Strong', jeton: 'jeton-strong' },
];

export class ErreurApi extends Error {
  constructor(
    message: string,
    readonly statut: number,
  ) {
    super(message);
  }
}

export function creerApi(jeton: string) {
  async function appeler<T>(chemin: string, init: RequestInit = {}): Promise<T> {
    const reponse = await fetch(`/api${chemin}`, {
      ...init,
      headers: {
        ...init.headers,
        authorization: `Bearer ${jeton}`,
        'content-type': 'application/json',
      },
    });
    const corps = await reponse.json().catch(() => null);
    if (!reponse.ok) {
      const message = Array.isArray(corps?.message) ? corps.message.join(', ') : corps?.message;
      throw new ErreurApi(message ?? `Erreur ${reponse.status}`, reponse.status);
    }
    return corps as T;
  }

  return {
    lister: () => appeler<Cible[]>('/cibles'),
    recalculer: (siren: string) => appeler<Cible>(`/cibles/${siren}/recalcul`, { method: 'POST' }),
    recalculerTout: () => appeler<Cible[]>('/cibles/recalcul', { method: 'POST' }),
    enrichir: (siren: string) =>
      appeler<Cible & { registre: EtatRegistre }>(`/cibles/${siren}/enrichissement`, {
        method: 'POST',
      }),
    parametres: () => appeler<Parametre[]>('/parametres'),
    modifierPoids: (cle: ChampNote, poids: number) =>
      appeler<Parametre>(`/parametres/${cle}`, {
        method: 'PATCH',
        body: JSON.stringify({ poids }),
      }),
  };
}

export type Api = ReturnType<typeof creerApi>;
