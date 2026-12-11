export interface Entreprise {
  effectif: number | null;
  resultat_net: number | null;
}

/** Données fictives. Le registre lui-même peut ignorer une valeur (null). */
export const ENTREPRISES: Record<string, Entreprise> = {
  "111111111": { effectif: 14, resultat_net: 90_000 },
  "222222222": { effectif: 9, resultat_net: 42_000 },
  "333333333": { effectif: 47, resultat_net: -18_000 },
  "444444444": { effectif: 18, resultat_net: 61_000 },
  "555555555": { effectif: 3, resultat_net: null },
};
