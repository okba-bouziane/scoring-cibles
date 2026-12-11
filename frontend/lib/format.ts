import type { ChampNote, Critere, Origine, Regle, Statut } from './api';

const MONTANTS: ChampNote[] = ['chiffre_affaires', 'resultat_net'];

const euros = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  notation: 'compact',
  maximumFractionDigits: 1,
});
const entier = new Intl.NumberFormat('fr-FR');
const jour = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

export const pourcentage = (valeur: number) => `${Math.round(valeur)} %`;

export function formaterValeur(cle: ChampNote, valeur: Critere['valeur']): string {
  if (valeur === null) return '';
  if (typeof valeur === 'string') return valeur;
  if (MONTANTS.includes(cle)) return euros.format(valeur);
  if (cle === 'effectif') return `${entier.format(valeur)} salarié${valeur > 1 ? 's' : ''}`;
  return entier.format(valeur);
}

const liste = (valeurs: string[]) =>
  valeurs.length === 1
    ? valeurs[0]
    : `${valeurs.slice(0, -1).join(', ')} ou ${valeurs[valeurs.length - 1]}`;

/** La règle en français, telle qu'on la lirait dans la grille de notation. */
export function decrireRegle(cle: ChampNote, regle: Regle): string {
  const nombre = (n: number) => (MONTANTS.includes(cle) ? euros.format(n) : entier.format(n));
  switch (regle.type) {
    case 'intervalle':
      return `Entre ${nombre(regle.min)} et ${nombre(regle.max)}${cle === 'effectif' ? ' salariés' : ''}`;
    case 'superieur':
      return regle.seuil === 0 ? 'Positif' : `Supérieur à ${nombre(regle.seuil)}`;
    case 'prefixe':
      return `Commence par ${liste(regle.valeurs)}`;
    case 'valeur':
      return liste(regle.valeurs) ?? '';
  }
}

export const LIBELLES_STATUT: Record<Statut, string> = {
  correspond: 'Correspond',
  ne_correspond_pas: 'Ne correspond pas',
  inconnu: 'Inconnu',
  indisponible: 'Indisponible',
};

const ORIGINES: Record<Origine, string> = { csv: 'Import CSV', registre: 'Registre' };

export function decrireOrigine(critere: Pick<Critere, 'origine' | 'date' | 'statut'>): string {
  if (critere.statut === 'indisponible')
    return 'Registre en panne lors de la dernière consultation';
  if (critere.origine === null) return 'Donnée absente';
  const date = critere.date ? `, ${jour.format(new Date(critere.date))}` : '';
  return `${ORIGINES[critere.origine]}${date}`;
}

/** Part de chaque critère dans la grille, pour dessiner le profil. */
export function partsDesPoids(criteres: Pick<Critere, 'poids'>[]): number[] {
  const total = criteres.reduce((somme, c) => somme + c.poids, 0);
  return criteres.map((c) => (total > 0 ? (c.poids * 100) / total : 100 / criteres.length));
}
