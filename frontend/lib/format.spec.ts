import { describe, expect, it } from 'vitest';
import type { ChampNote, Regle } from './api';
import { decrireOrigine, decrireRegle, formaterValeur, partsDesPoids } from './format';
import { TEXTES } from './i18n';

const espaces = (texte: string) => texte.replace(/\s/g, ' ');

describe('decrireRegle', () => {
  it.each([
    [
      'chiffre_affaires',
      { type: 'intervalle', min: 500_000, max: 2_000_000 },
      'Entre 500 k € et 2 M €',
      'Between €500K and €2M',
    ],
    [
      'effectif',
      { type: 'intervalle', min: 5, max: 30 },
      'Entre 5 et 30 salariés',
      'Between 5 and 30 employees',
    ],
    [
      'naf',
      { type: 'prefixe', valeurs: ['62', '63'] },
      'Commence par 62 ou 63',
      'Starts with 62 or 63',
    ],
    ['region', { type: 'valeur', valeurs: ['Grand Est'] }, 'Grand Est', 'Grand Est'],
    ['resultat_net', { type: 'superieur', seuil: 0 }, 'Positif', 'Positive'],
  ] as [ChampNote, Regle, string, string][])('%s', (cle, regle, francais, anglais) => {
    expect(espaces(decrireRegle(cle, regle, 'fr'))).toBe(francais);
    expect(espaces(decrireRegle(cle, regle, 'en'))).toBe(anglais);
  });
});

describe('formaterValeur', () => {
  it('formate selon le critère et la langue, et laisse vide une valeur absente', () => {
    expect(espaces(formaterValeur('chiffre_affaires', 1_200_000, 'fr'))).toBe('1,2 M €');
    expect(formaterValeur('chiffre_affaires', 1_200_000, 'en')).toBe('€1.2M');
    expect(formaterValeur('effectif', 1, 'fr')).toBe('1 salarié');
    expect(formaterValeur('effectif', 12, 'en')).toBe('12 employees');
    expect(formaterValeur('effectif', null, 'fr')).toBe('');
  });
});

describe('decrireOrigine', () => {
  it('distingue une donnée absente d’une source en panne', () => {
    expect(decrireOrigine({ origine: null, date: null, statut: 'inconnu' }, 'fr')).toBe(
      'Donnée absente',
    );
    expect(decrireOrigine({ origine: null, date: null, statut: 'indisponible' }, 'fr')).toMatch(
      /panne/,
    );
    const registre = {
      origine: 'registre',
      date: '2026-12-11T10:00:00Z',
      statut: 'correspond',
    } as const;
    expect(decrireOrigine(registre, 'fr')).toBe('Registre, 11 décembre 2026');
    expect(decrireOrigine(registre, 'en')).toBe('Registry, December 11, 2026');
  });
});

describe('partsDesPoids', () => {
  it('répartit la largeur selon les poids, même s’ils sont tous nuls', () => {
    expect(partsDesPoids([{ poids: 30 }, { poids: 10 }])).toEqual([75, 25]);
    expect(partsDesPoids([{ poids: 0 }, { poids: 0 }])).toEqual([50, 50]);
  });
});

describe('traductions', () => {
  it('ont les mêmes clés en français et en anglais', () => {
    const cles = (objet: object): string[] =>
      Object.entries(objet).flatMap(([cle, valeur]) =>
        typeof valeur === 'object' ? cles(valeur).map((c) => `${cle}.${c}`) : [cle],
      );
    expect(cles(TEXTES.en).sort()).toEqual(cles(TEXTES.fr).sort());
  });
});
