import { describe, expect, it } from 'vitest';
import type { ChampNote, Regle } from './api';
import { decrireOrigine, decrireRegle, formaterValeur, partsDesPoids } from './format';

const espaces = (texte: string) => texte.replace(/\s/g, ' ');

describe('decrireRegle', () => {
  it.each([
    [
      'chiffre_affaires',
      { type: 'intervalle', min: 500_000, max: 2_000_000 },
      'Entre 500 k € et 2 M €',
    ],
    ['effectif', { type: 'intervalle', min: 5, max: 30 }, 'Entre 5 et 30 salariés'],
    ['naf', { type: 'prefixe', valeurs: ['62', '63'] }, 'Commence par 62 ou 63'],
    ['region', { type: 'valeur', valeurs: ['Grand Est'] }, 'Grand Est'],
    ['resultat_net', { type: 'superieur', seuil: 0 }, 'Positif'],
  ] as [ChampNote, Regle, string][])('%s', (cle, regle, attendu) => {
    expect(espaces(decrireRegle(cle, regle))).toBe(attendu);
  });
});

describe('formaterValeur', () => {
  it('formate selon le critère et laisse vide une valeur absente', () => {
    expect(espaces(formaterValeur('chiffre_affaires', 1_200_000))).toBe('1,2 M €');
    expect(formaterValeur('effectif', 1)).toBe('1 salarié');
    expect(formaterValeur('effectif', 12)).toBe('12 salariés');
    expect(formaterValeur('effectif', null)).toBe('');
  });
});

describe('decrireOrigine', () => {
  it('distingue une donnée absente d’une source en panne', () => {
    expect(decrireOrigine({ origine: null, date: null, statut: 'inconnu' })).toBe('Donnée absente');
    expect(decrireOrigine({ origine: null, date: null, statut: 'indisponible' })).toMatch(/panne/);
    expect(
      decrireOrigine({ origine: 'registre', date: '2026-12-11T10:00:00Z', statut: 'correspond' }),
    ).toBe('Registre, 11 décembre 2026');
  });
});

describe('partsDesPoids', () => {
  it('répartit la largeur selon les poids, même s’ils sont tous nuls', () => {
    expect(partsDesPoids([{ poids: 30 }, { poids: 10 }])).toEqual([75, 25]);
    expect(partsDesPoids([{ poids: 0 }, { poids: 0 }])).toEqual([50, 50]);
  });
});
