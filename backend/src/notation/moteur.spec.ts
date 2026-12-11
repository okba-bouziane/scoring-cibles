import { estIncomplet, noter, resumer } from './moteur.js';
import { PARAMETRES_INITIAUX } from './parametres-initiaux.js';
import { CHAMPS_NOTES, type ChampNote, type Entrees } from './types.js';

function entrees(valeurs: Partial<Record<ChampNote, number | string>>): Entrees {
  return Object.fromEntries(
    CHAMPS_NOTES.map((champ) => {
      const valeur = valeurs[champ] ?? null;
      return [
        champ,
        valeur === null
          ? { valeur, origine: null, date: null }
          : { valeur, origine: 'csv', date: '2026-01-01T00:00:00.000Z' },
      ];
    }),
  ) as Entrees;
}

const statut = (champ: ChampNote, valeur?: number | string) =>
  noter(entrees({ [champ]: valeur }), PARAMETRES_INITIAUX).criteres.find((c) => c.cle === champ)
    ?.statut;

describe('noter', () => {
  it.each([
    [
      'Alpha',
      {
        chiffre_affaires: 1_200_000,
        effectif: 12,
        naf: '6201Z',
        region: 'Grand Est',
        resultat_net: 85_000,
      },
      100,
      100,
    ],
    ['Beta', { effectif: 8, naf: '7022Z', region: 'Grand Est' }, 3500 / 60, 60],
    [
      'Gamma',
      {
        chiffre_affaires: 3_500_000,
        effectif: 45,
        naf: '6311Z',
        region: 'Île-de-France',
        resultat_net: -20_000,
      },
      25,
      100,
    ],
    ['Delta', { chiffre_affaires: 800_000, naf: '6202A', region: 'Grand Est' }, 100, 70],
    ['Epsilon', { naf: '6312Z', region: 'Hauts-de-France' }, 62.5, 40],
  ])('note %s comme attendu', (_nom, valeurs, score, completude) => {
    const resultat = noter(entrees(valeurs), PARAMETRES_INITIAUX);
    expect(resultat.score).toBeCloseTo(score, 10);
    expect(resultat.completude).toBe(completude);
  });

  it("ne donne pas de score quand tous les critères sont inconnus, plutôt qu'un 0 trompeur", () => {
    const resultat = noter(entrees({}), PARAMETRES_INITIAUX);
    expect(resultat.score).toBeNull();
    expect(resultat.completude).toBe(0);
    expect(resultat.criteres.every((c) => c.statut === 'inconnu')).toBe(true);
    expect(resumer(resultat)).toBe('Score non calculable : aucun critère connu');
  });

  it("distingue un score de 0 (rien ne correspond) d'un score absent", () => {
    const resultat = noter(entrees({ naf: '7022Z' }), PARAMETRES_INITIAUX);
    expect(resultat.score).toBe(0);
    expect(resultat.completude).toBe(25);
  });

  it('traite 0 comme une valeur connue', () => {
    expect(statut('resultat_net', 0)).toBe('ne_correspond_pas');
    expect(statut('effectif', 0)).toBe('ne_correspond_pas');
    expect(statut('effectif')).toBe('inconnu');
  });

  it.each([
    ['chiffre_affaires', 499_999, 'ne_correspond_pas'],
    ['chiffre_affaires', 500_000, 'correspond'],
    ['chiffre_affaires', 2_000_000, 'correspond'],
    ['chiffre_affaires', 2_000_001, 'ne_correspond_pas'],
    ['effectif', 4, 'ne_correspond_pas'],
    ['effectif', 5, 'correspond'],
    ['effectif', 30, 'correspond'],
    ['effectif', 31, 'ne_correspond_pas'],
    ['resultat_net', 1, 'correspond'],
    ['naf', '1620Z', 'ne_correspond_pas'],
    ['region', 'grand est ', 'correspond'],
  ] as const)('applique les bornes : %s = %s → %s', (champ, valeur, attendu) => {
    expect(statut(champ, valeur)).toBe(attendu);
  });

  it('suit les paramètres reçus, pas des valeurs codées en dur', () => {
    const parametres = PARAMETRES_INITIAUX.map((p) => (p.cle === 'naf' ? { ...p, poids: 60 } : p));
    const resultat = noter(entrees({ effectif: 8, naf: '7022Z', region: 'Grand Est' }), parametres);
    expect(resultat.score).toBeCloseTo(3500 / 95, 10);
    expect(resultat.completude).toBeCloseTo(9500 / 135, 10);
  });

  it("sépare indisponible et inconnu, sans compter ni l'un ni l'autre", () => {
    const donnees = entrees({ chiffre_affaires: 800_000, naf: '6202A', region: 'Grand Est' });
    donnees.effectif.indisponible = true;
    const resultat = noter(donnees, PARAMETRES_INITIAUX);

    expect(resultat).toMatchObject({ score: 100, completude: 70 });
    expect(resultat.criteres.find((c) => c.cle === 'effectif')?.statut).toBe('indisponible');
    expect(resultat.criteres.find((c) => c.cle === 'resultat_net')?.statut).toBe('inconnu');
    expect(estIncomplet(resultat.criteres)).toBe(true);
    expect(resumer(resultat)).toBe(
      '100 % calculé sur 70 % des critères (incomplet : registre indisponible)',
    );
  });

  it('ne divise pas par zéro quand tous les poids sont nuls', () => {
    const parametres = PARAMETRES_INITIAUX.map((p) => ({ ...p, poids: 0 }));
    const resultat = noter(entrees({ naf: '6201Z' }), parametres);
    expect(resultat).toMatchObject({ score: null, completude: 0 });
  });
});

describe('resumer', () => {
  it('affiche toujours le score avec sa complétude', () => {
    expect(resumer({ score: 3500 / 60, completude: 60, criteres: [] })).toBe(
      '58 % calculé sur 60 % des critères',
    );
  });
});
