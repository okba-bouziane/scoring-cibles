import { parse } from 'csv-parse/sync';

export interface LigneCible {
  siren: string;
  nom: string;
  entite: string;
  chiffre_affaires: number | null;
  effectif: number | null;
  naf: string | null;
  region: string | null;
  resultat_net: number | null;
}

export class CsvInvalide extends Error {
  constructor(readonly erreurs: string[]) {
    super('Fichier CSV invalide');
  }
}

const COLONNES = [
  'siren',
  'nom',
  'entite',
  'chiffre_affaires',
  'effectif',
  'naf',
  'region',
  'resultat_net',
] as const;

const EFFECTIF_MAX = 2_147_483_647;

/**
 * Lit tout le fichier avant de rendre la main : soit toutes les lignes sont valides,
 * soit l'appelant reçoit la liste complète des erreurs. Une cellule vide devient null.
 */
export function lireCsv(contenu: string | Buffer): LigneCible[] {
  let lignes: { record: Record<string, string>; info: { lines: number } }[];
  try {
    lignes = parse(contenu, {
      columns: (entetes: string[]) => {
        const manquantes = COLONNES.filter((c) => !entetes.includes(c));
        if (manquantes.length > 0) {
          throw new CsvInvalide([`Colonnes manquantes : ${manquantes.join(', ')}`]);
        }
        return entetes;
      },
      bom: true,
      trim: true,
      skip_empty_lines: true,
      info: true,
    }) as unknown as typeof lignes;
  } catch (e) {
    if (e instanceof CsvInvalide) throw e;
    throw new CsvInvalide([e instanceof Error ? e.message : String(e)]);
  }

  const erreurs: string[] = [];
  const dejaVus = new Set<string>();

  const cibles = lignes.map(({ record, info }): LigneCible => {
    const signaler = (message: string) => erreurs.push(`Ligne ${info.lines} : ${message}`);
    const texte = (colonne: string) => record[colonne] || null;
    const obligatoire = (colonne: string) => {
      if (!record[colonne]) signaler(`${colonne} est obligatoire`);
      return record[colonne] ?? '';
    };
    const entier = (colonne: string, min: number, max: number) => {
      const brut = texte(colonne);
      if (brut === null) return null;
      const nombre = Number(brut);
      if (!/^-?\d+$/.test(brut) || nombre < min || nombre > max) {
        signaler(`${colonne} invalide (« ${brut} »)`);
      }
      return nombre;
    };

    const siren = record.siren ?? '';
    if (!/^\d{9}$/.test(siren)) signaler(`siren invalide (« ${siren} »), 9 chiffres attendus`);
    else if (dejaVus.has(siren)) signaler(`siren ${siren} en double`);
    dejaVus.add(siren);

    return {
      siren,
      nom: obligatoire('nom'),
      entite: obligatoire('entite'),
      chiffre_affaires: entier('chiffre_affaires', 0, Number.MAX_SAFE_INTEGER),
      effectif: entier('effectif', 0, EFFECTIF_MAX),
      naf: texte('naf'),
      region: texte('region'),
      resultat_net: entier('resultat_net', Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER),
    };
  });

  if (cibles.length === 0) erreurs.push('Le fichier ne contient aucune cible');
  if (erreurs.length > 0) throw new CsvInvalide(erreurs);
  return cibles;
}
