import type { ChampNote, Critere, Regle } from './api';
import { LOCALES, TEXTES, type Langue } from './i18n';

const MONTANTS: ChampNote[] = ['chiffre_affaires', 'resultat_net'];

const euros = (langue: Langue) =>
  new Intl.NumberFormat(LOCALES[langue], {
    style: 'currency',
    currency: 'EUR',
    notation: 'compact',
    maximumFractionDigits: 1,
  });
const entier = (langue: Langue) => new Intl.NumberFormat(LOCALES[langue]);

export const pourcentage = (valeur: number) => `${Math.round(valeur)} %`;

export function formaterDate(date: string, langue: Langue, avecHeure = false): string {
  return new Intl.DateTimeFormat(LOCALES[langue], {
    dateStyle: 'long',
    ...(avecHeure && { timeStyle: 'short' }),
  }).format(new Date(date));
}

export function formaterValeur(cle: ChampNote, valeur: Critere['valeur'], langue: Langue): string {
  if (valeur === null) return '';
  if (typeof valeur === 'string') return valeur;
  if (MONTANTS.includes(cle)) return euros(langue).format(valeur);
  if (cle === 'effectif')
    return `${entier(langue).format(valeur)} ${TEXTES[langue].salaries(valeur)}`;
  return entier(langue).format(valeur);
}

/** La règle en clair, telle qu'on la lirait dans la grille de notation. */
export function decrireRegle(cle: ChampNote, regle: Regle, langue: Langue): string {
  const { regles } = TEXTES[langue];
  const nombre = (n: number) => (MONTANTS.includes(cle) ? euros(langue) : entier(langue)).format(n);
  const liste = (valeurs: string[]) =>
    valeurs.length === 1
      ? (valeurs[0] ?? '')
      : `${valeurs.slice(0, -1).join(', ')} ${regles.ou} ${valeurs[valeurs.length - 1]}`;

  switch (regle.type) {
    case 'intervalle': {
      const texte = regles.entre(nombre(regle.min), nombre(regle.max));
      return cle === 'effectif' ? `${texte} ${regles.salaries}` : texte;
    }
    case 'superieur':
      return regle.seuil === 0 ? regles.positif : regles.superieur(nombre(regle.seuil));
    case 'prefixe':
      return regles.commencePar(liste(regle.valeurs));
    case 'valeur':
      return liste(regle.valeurs);
  }
}

export function decrireOrigine(
  critere: Pick<Critere, 'origine' | 'date' | 'statut'>,
  langue: Langue,
): string {
  const textes = TEXTES[langue];
  if (critere.statut === 'indisponible') return textes.registreEnPanne;
  if (critere.origine === null) return textes.donneeAbsente;
  const origine = textes.origines[critere.origine];
  return critere.date ? `${origine}, ${formaterDate(critere.date, langue)}` : origine;
}

/** Part de chaque critère dans la grille, pour dessiner le profil. */
export function partsDesPoids(criteres: Pick<Critere, 'poids'>[]): number[] {
  const total = criteres.reduce((somme, c) => somme + c.poids, 0);
  return criteres.map((c) => (total > 0 ? (c.poids * 100) / total : 100 / criteres.length));
}
