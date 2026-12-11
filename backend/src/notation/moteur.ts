import type {
  CritereNote,
  Entree,
  Entrees,
  Parametre,
  Regle,
  ResultatNotation,
  Statut,
} from './types.js';

const normaliser = (texte: string) => texte.trim().toLocaleLowerCase('fr');

function respecteRegle(valeur: number | string, regle: Regle): boolean {
  switch (regle.type) {
    case 'intervalle':
      return Number(valeur) >= regle.min && Number(valeur) <= regle.max;
    case 'superieur':
      return Number(valeur) > regle.seuil;
    case 'prefixe':
      return regle.valeurs.some((v) => normaliser(String(valeur)).startsWith(normaliser(v)));
    case 'valeur':
      return regle.valeurs.some((v) => normaliser(String(valeur)) === normaliser(v));
  }
}

function determinerStatut(entree: Entree, regle: Regle): Statut {
  // Comparaison explicite à null : 0 est une valeur connue.
  if (entree.valeur === null) return 'inconnu';
  return respecteRegle(entree.valeur, regle) ? 'correspond' : 'ne_correspond_pas';
}

const sommePoids = (criteres: CritereNote[]) => criteres.reduce((total, c) => total + c.poids, 0);

/**
 * Fonction pure : mêmes entrées et mêmes paramètres donnent toujours le même résultat.
 * C'est ce qui permet de rejouer un calcul enregistré.
 */
export function noter(entrees: Entrees, parametres: Parametre[]): ResultatNotation {
  const criteres = parametres.map(({ cle, libelle, poids, regle }): CritereNote => {
    const entree = entrees[cle];
    return { cle, libelle, poids, ...entree, statut: determinerStatut(entree, regle) };
  });

  const total = sommePoids(criteres);
  const connus = sommePoids(criteres.filter((c) => c.statut !== 'inconnu'));
  const correspondants = sommePoids(criteres.filter((c) => c.statut === 'correspond'));

  return {
    score: connus > 0 ? (correspondants * 100) / connus : null,
    completude: total > 0 ? (connus * 100) / total : 0,
    criteres,
  };
}

export function resumer({
  score,
  completude,
}: Pick<ResultatNotation, 'score' | 'completude'>): string {
  if (score === null) return 'Score non calculable : aucun critère connu';
  return `${Math.round(score)} % calculé sur ${Math.round(completude)} % des critères`;
}
