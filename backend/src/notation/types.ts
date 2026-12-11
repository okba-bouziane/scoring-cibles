export const CHAMPS_NUMERIQUES = ['chiffre_affaires', 'effectif', 'resultat_net'] as const;
export const CHAMPS_TEXTE = ['naf', 'region'] as const;
export const CHAMPS_NOTES = [...CHAMPS_NUMERIQUES, ...CHAMPS_TEXTE] as const;

/** Champs que le registre sait compléter. */
export const CHAMPS_REGISTRE = ['effectif', 'resultat_net'] as const;

export type ChampRegistre = (typeof CHAMPS_REGISTRE)[number];
export type ChampNumerique = (typeof CHAMPS_NUMERIQUES)[number];
export type ChampTexte = (typeof CHAMPS_TEXTE)[number];
export type ChampNote = (typeof CHAMPS_NOTES)[number];

export type Regle =
  /** Bornes incluses. */
  | { type: 'intervalle'; min: number; max: number }
  /** Strictement supérieur au seuil. */
  | { type: 'superieur'; seuil: number }
  | { type: 'prefixe'; valeurs: string[] }
  | { type: 'valeur'; valeurs: string[] };

export interface Parametre {
  cle: ChampNote;
  libelle: string;
  poids: number;
  regle: Regle;
}

export type Origine = 'csv' | 'registre';

export interface Provenance {
  origine: Origine;
  date: string;
}

export interface Entree {
  valeur: number | string | null;
  origine: Origine | null;
  date: string | null;
  /** Présent quand la valeur manque parce que la source était en panne. */
  indisponible?: true;
}

export type Entrees = Record<ChampNote, Entree>;

export type Statut = 'correspond' | 'ne_correspond_pas' | 'inconnu' | 'indisponible';

export interface CritereNote extends Entree {
  cle: ChampNote;
  libelle: string;
  poids: number;
  statut: Statut;
}

export interface ResultatNotation {
  /** Pourcentage non arrondi, ou null si aucun critère n'est connu. */
  score: number | null;
  completude: number;
  criteres: CritereNote[];
}
