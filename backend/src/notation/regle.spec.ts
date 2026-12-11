import { lireRegle } from './regle.js';

describe('lireRegle', () => {
  it('accepte une règle valide et ignore les champs en trop', () => {
    expect(lireRegle('effectif', { type: 'intervalle', min: 1, max: 9, autre: 'x' })).toEqual({
      type: 'intervalle',
      min: 1,
      max: 9,
    });
  });

  it.each([
    ['bornes inversées', 'effectif', { type: 'intervalle', min: 9, max: 1 }],
    ['borne non numérique', 'effectif', { type: 'intervalle', min: '1', max: 9 }],
    ['liste vide', 'naf', { type: 'prefixe', valeurs: [] }],
    ['préfixe vide, qui correspondrait à tout', 'naf', { type: 'prefixe', valeurs: [''] }],
    ['règle numérique sur un texte', 'region', { type: 'superieur', seuil: 0 }],
    ['type inconnu', 'naf', { type: 'regex' }],
  ] as const)('refuse : %s', (_cas, champ, regle) => {
    expect(lireRegle(champ, regle)).toHaveProperty('erreur');
  });
});
