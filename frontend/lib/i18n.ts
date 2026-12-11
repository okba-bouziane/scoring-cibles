import type { ChampNote, EtatRegistre, Origine, Statut } from './api';

export type Langue = 'fr' | 'en';
export const LANGUES: Langue[] = ['fr', 'en'];

/** Locale utilisée pour les nombres, les montants et les dates. */
export const LOCALES: Record<Langue, string> = { fr: 'fr-FR', en: 'en-US' };

const fr = {
  titre: "Cibles d'acquisition",
  entite: 'Entité',
  langue: 'Langue',
  intro: (entite: string) =>
    `Les cibles de l'entité ${entite}, de la mieux notée à la moins bien notée. Une donnée inconnue ne compte ni pour ni contre : le score indique sur quelle part de la grille il a été calculé.`,
  modifierPonderation: 'Modifier la pondération',
  recalculerTout: 'Recalculer toutes les cibles',
  recalculEnCours: 'Recalcul…',
  toutRecalcule: 'Toutes les cibles ont été recalculées.',
  perimesTitre: 'Pondération modifiée',
  perimes:
    "Certains scores utilisent encore l'ancienne pondération. Recalculez les cibles pour appliquer la nouvelle.",
  erreurChargement: 'Impossible de charger les cibles',
  vide: (entite: string) =>
    `Aucune cible pour l'entité ${entite}. Importez un CSV depuis l'API (POST /api/cibles/import).`,
  legende: 'Légende du profil',
  colonnes: {
    rang: 'Rang',
    entreprise: 'Entreprise',
    score: 'Score',
    profil: 'Profil des critères',
  },
  legendeTableau:
    'Cibles triées par score décroissant. Choisissez une cible pour voir le détail de chaque critère.',
  scoreBase: (completude: string) => `calculé sur ${completude} des critères`,
  aucunCritere: 'aucun critère connu',
  registreIndisponible: 'Registre indisponible',
  entiteDe: (entite: string) => `entité ${entite}`,
  incompletTitre: 'Score incomplet',
  incomplet: 'Le registre était en panne lors de la dernière consultation.',
  perimeCible:
    'Score calculé avec une ancienne pondération. Recalculez pour appliquer la grille actuelle.',
  attendu: 'Attendu',
  poids: 'Poids',
  origine: 'Origine',
  partGrille: (part: string) => `${part} de la grille`,
  nonObtenue: 'Non obtenue',
  nonRenseignee: 'Non renseignée',
  completer: 'Compléter depuis le registre',
  consultation: 'Consultation du registre…',
  recalculer: 'Recalculer',
  recalcule: 'Score recalculé avec la pondération en vigueur.',
  registre: {
    trouve: 'Données complétées depuis le registre.',
    absent: 'Le registre ne connaît pas cette entreprise. Les critères restent inconnus.',
    panne:
      'Le registre ne répond pas. Les critères concernés sont marqués indisponibles ; réessayez plus tard.',
    non_sollicite: 'Aucune donnée à compléter : le registre n’a pas été consulté.',
  } satisfies Record<EtatRegistre, string>,
  calcul: (id: number, date: string) => `Calcul n° ${id} du ${date}`,
  ponderation: 'Pondération',
  ponderationDescription: 'Commune à tout le groupe. Les scores changent au prochain recalcul.',
  enregistrer: 'Enregistrer la pondération',
  enregistrement: 'Enregistrement…',
  aucunPoidsModifie: 'Aucun poids modifié.',
  ponderationEnregistree: 'Pondération enregistrée.',
  chargement: 'Chargement…',
  statuts: {
    correspond: 'Correspond',
    ne_correspond_pas: 'Ne correspond pas',
    inconnu: 'Inconnu',
    indisponible: 'Indisponible',
  } satisfies Record<Statut, string>,
  origines: { csv: 'Import CSV', registre: 'Registre' } satisfies Record<Origine, string>,
  donneeAbsente: 'Donnée absente',
  registreEnPanne: 'Registre en panne lors de la dernière consultation',
  criteres: {
    chiffre_affaires: "Chiffre d'affaires",
    effectif: 'Effectif',
    naf: 'Code NAF',
    region: 'Région',
    resultat_net: 'Résultat net',
  } satisfies Record<ChampNote, string>,
  regles: {
    entre: (min: string, max: string) => `Entre ${min} et ${max}`,
    salaries: 'salariés',
    positif: 'Positif',
    superieur: (seuil: string) => `Supérieur à ${seuil}`,
    commencePar: (valeurs: string) => `Commence par ${valeurs}`,
    ou: 'ou',
  },
  salaries: (n: number): string => (n > 1 ? 'salariés' : 'salarié'),
};

export type Textes = typeof fr;

const en: Textes = {
  titre: 'Acquisition targets',
  entite: 'Entity',
  langue: 'Language',
  intro: (entite) =>
    `${entite} targets, from highest to lowest score. Unknown data counts neither for nor against: each score shows how much of the grid it is based on.`,
  modifierPonderation: 'Edit weights',
  recalculerTout: 'Recalculate all targets',
  recalculEnCours: 'Recalculating…',
  toutRecalcule: 'All targets have been recalculated.',
  perimesTitre: 'Weights changed',
  perimes:
    'Some scores still use the previous weights. Recalculate the targets to apply the new ones.',
  erreurChargement: 'Could not load the targets',
  vide: (entite) =>
    `No targets for ${entite} yet. Import a CSV through the API (POST /api/cibles/import).`,
  legende: 'Profile legend',
  colonnes: { rang: 'Rank', entreprise: 'Company', score: 'Score', profil: 'Criteria profile' },
  legendeTableau: 'Targets sorted by score, highest first. Select a target to see each criterion.',
  scoreBase: (completude) => `based on ${completude} of criteria`,
  aucunCritere: 'no known criteria',
  registreIndisponible: 'Registry unavailable',
  entiteDe: (entite) => `${entite} entity`,
  incompletTitre: 'Incomplete score',
  incomplet: 'The registry was down at the last lookup.',
  perimeCible: 'Score calculated with previous weights. Recalculate to apply the current grid.',
  attendu: 'Expected',
  poids: 'Weight',
  origine: 'Source',
  partGrille: (part) => `${part} of the grid`,
  nonObtenue: 'Not obtained',
  nonRenseignee: 'Not provided',
  completer: 'Fill in from the registry',
  consultation: 'Looking up the registry…',
  recalculer: 'Recalculate',
  recalcule: 'Score recalculated with the current weights.',
  registre: {
    trouve: 'Data filled in from the registry.',
    absent: 'The registry does not know this company. The criteria stay unknown.',
    panne:
      'The registry is not responding. The affected criteria are marked unavailable; try again later.',
    non_sollicite: 'Nothing to fill in: the registry was not called.',
  },
  calcul: (id, date) => `Calculation #${id}, ${date}`,
  ponderation: 'Weights',
  ponderationDescription: 'Shared by the whole group. Scores change at the next recalculation.',
  enregistrer: 'Save weights',
  enregistrement: 'Saving…',
  aucunPoidsModifie: 'No weight changed.',
  ponderationEnregistree: 'Weights saved.',
  chargement: 'Loading…',
  statuts: {
    correspond: 'Matches',
    ne_correspond_pas: 'Does not match',
    inconnu: 'Unknown',
    indisponible: 'Unavailable',
  },
  origines: { csv: 'CSV import', registre: 'Registry' },
  donneeAbsente: 'No data',
  registreEnPanne: 'Registry down at the last lookup',
  criteres: {
    chiffre_affaires: 'Revenue',
    effectif: 'Headcount',
    naf: 'NAF code',
    region: 'Region',
    resultat_net: 'Net income',
  },
  regles: {
    entre: (min, max) => `Between ${min} and ${max}`,
    salaries: 'employees',
    positif: 'Positive',
    superieur: (seuil) => `Above ${seuil}`,
    commencePar: (valeurs) => `Starts with ${valeurs}`,
    ou: 'or',
  },
  salaries: (n) => (n > 1 ? 'employees' : 'employee'),
};

export const TEXTES: Record<Langue, Textes> = { fr, en };
