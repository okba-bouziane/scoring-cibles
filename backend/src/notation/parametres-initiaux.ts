import type { Parametre } from './types.js';

/** Grille de départ. Ensuite, seule la table parametre_notation fait foi. */
export const PARAMETRES_INITIAUX: Parametre[] = [
  {
    cle: 'chiffre_affaires',
    libelle: "Chiffre d'affaires",
    poids: 30,
    regle: { type: 'intervalle', min: 500_000, max: 2_000_000 },
  },
  {
    cle: 'effectif',
    libelle: 'Effectif',
    poids: 20,
    regle: { type: 'intervalle', min: 5, max: 30 },
  },
  { cle: 'naf', libelle: 'Code NAF', poids: 25, regle: { type: 'prefixe', valeurs: ['62', '63'] } },
  {
    cle: 'region',
    libelle: 'Région',
    poids: 15,
    regle: { type: 'valeur', valeurs: ['Grand Est'] },
  },
  {
    cle: 'resultat_net',
    libelle: 'Résultat net',
    poids: 10,
    regle: { type: 'superieur', seuil: 0 },
  },
];
