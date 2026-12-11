import { readFileSync } from 'node:fs';
import { CsvInvalide, lireCsv } from './lecture-csv.js';

const ENTETE = 'siren,nom,entite,chiffre_affaires,effectif,naf,region,resultat_net';

function erreursDe(csv: string): string[] {
  try {
    lireCsv(csv);
  } catch (e) {
    if (e instanceof CsvInvalide) return e.erreurs;
    throw e;
  }
  return [];
}

describe('lireCsv', () => {
  it('lit le fichier fourni et garde les cellules vides à null', () => {
    const cibles = lireCsv(readFileSync(new URL('../../data/cibles.csv', import.meta.url)));
    expect(cibles).toHaveLength(5);
    expect(cibles[1]).toEqual({
      siren: '222222222',
      nom: 'Beta Conseil',
      entite: 'Strong',
      chiffre_affaires: null,
      effectif: 8,
      naf: '7022Z',
      region: 'Grand Est',
      resultat_net: null,
    });
    expect(cibles[2]).toMatchObject({ region: 'Île-de-France', resultat_net: -20000 });
  });

  it('ne confond pas 0 et une cellule vide', () => {
    expect(lireCsv(`${ENTETE}\n111111111,A,Horus,0,0,,,0`)[0]).toMatchObject({
      chiffre_affaires: 0,
      effectif: 0,
      resultat_net: 0,
      naf: null,
    });
  });

  it('signale toutes les erreurs avec leur numéro de ligne', () => {
    const erreurs = erreursDe(
      `${ENTETE}\n123,A,Horus,,,,,\n111111111,,Horus,abc,-1,,,\n222222222,B,Horus,,,,,\n222222222,C,Horus,,,,,`,
    );
    expect(erreurs).toEqual([
      'Ligne 2 : siren invalide (« 123 »), 9 chiffres attendus',
      'Ligne 3 : nom est obligatoire',
      'Ligne 3 : chiffre_affaires invalide (« abc »)',
      'Ligne 3 : effectif invalide (« -1 »)',
      'Ligne 5 : siren 222222222 en double',
    ]);
  });

  it('refuse un fichier vide ou sans les bonnes colonnes', () => {
    expect(erreursDe('')).toEqual(['Le fichier ne contient aucune cible']);
    expect(erreursDe('siren,nom\n111111111,A')[0]).toMatch(/^Colonnes manquantes : entite/);
  });
});
