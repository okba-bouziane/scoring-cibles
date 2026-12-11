import { readFileSync } from 'node:fs';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { configurerApp } from '../src/configurer-app.js';

const CSV = readFileSync(new URL('../data/cibles.csv', import.meta.url));
const ENTETE = 'siren,nom,entite,chiffre_affaires,effectif,naf,region,resultat_net';

describe('API des cibles', () => {
  let app: INestApplication<App>;
  const en = (jeton: string) => request.agent(app.getHttpServer()).auth(jeton, { type: 'bearer' });
  const horus = () => en('jeton-horus');
  const strong = () => en('jeton-strong');
  const importer = (contenu: Buffer | string, api = horus()) =>
    api.post('/api/cibles/import').attach('fichier', Buffer.from(contenu), 'cibles.csv');

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configurerApp(app);
    await app.init();
  });

  beforeEach(async () => {
    await app.get(DataSource).query('TRUNCATE cible CASCADE');
    await horus().patch('/api/parametres/naf').send({ poids: 25 }).expect(200);
    const bilan = { mises_a_jour: 0 };
    await importer(CSV).expect(201, { importees: 3, creees: 3, ...bilan, ignorees: 2 });
    await importer(CSV, strong()).expect(201, { importees: 2, creees: 2, ...bilan, ignorees: 3 });
  });

  afterAll(() => app?.close());

  it("liste les cibles de l'entité, triées par score puis par complétude", async () => {
    const lister = async (api: ReturnType<typeof horus>) =>
      (await api.get('/api/cibles').expect(200)).body.map((c: { nom: string; resume: string }) => [
        c.nom,
        c.resume,
      ]);
    expect(await lister(horus())).toEqual([
      ['Alpha Logiciels', '100 % calculé sur 100 % des critères'],
      ['Delta Info', '100 % calculé sur 70 % des critères'],
      ['Gamma Data', '25 % calculé sur 100 % des critères'],
    ]);
    expect(await lister(strong())).toEqual([
      ['Epsilon Web', '63 % calculé sur 40 % des critères'],
      ['Beta Conseil', '58 % calculé sur 60 % des critères'],
    ]);
  });

  describe('permissions par entité', () => {
    it('refuse une requête sans jeton ou avec un jeton inconnu', async () => {
      await request(app.getHttpServer()).get('/api/cibles').expect(401);
      await en('autre').get('/api/parametres').expect(401);
    });

    it("refuse tout accès direct à une cible d'une autre entité", async () => {
      const beta = (await strong().get('/api/cibles/222222222').expect(200)).body;

      await horus().get('/api/cibles/222222222').expect(403);
      await horus().get('/api/cibles/222222222/calculs').expect(403);
      await horus().post('/api/cibles/222222222/recalcul').expect(403);
      await horus().post(`/api/cibles/222222222/calculs/${beta.calculId}/rejeu`).expect(403);

      expect((await strong().get('/api/cibles/222222222/calculs')).body).toHaveLength(1);
    });

    it("ne recalcule que les cibles de l'entité", async () => {
      await horus().post('/api/cibles/recalcul').expect(200);
      expect((await horus().get('/api/cibles/111111111/calculs')).body).toHaveLength(2);
      expect((await strong().get('/api/cibles/222222222/calculs')).body).toHaveLength(1);
    });

    it("empêche de s'approprier la cible d'une autre entité par un import", async () => {
      await importer(`${ENTETE}\n222222222,Beta volée,Horus,,,,,`).expect(403);
      const { body } = await strong().get('/api/cibles/222222222').expect(200);
      expect(body).toMatchObject({ nom: 'Beta Conseil', entite: 'Strong' });
    });
  });

  it("détaille chaque critère avec l'origine de sa valeur", async () => {
    const { body } = await horus().get('/api/cibles/444444444').expect(200);
    const parCle = Object.fromEntries(body.criteres.map((c: { cle: string }) => [c.cle, c]));
    expect(parCle.chiffre_affaires).toMatchObject({
      valeur: 800000,
      statut: 'correspond',
      origine: 'csv',
      date: expect.any(String),
      regle: { type: 'intervalle', min: 500000, max: 2000000 },
    });
    expect(parCle.effectif).toMatchObject({ valeur: null, statut: 'inconnu', origine: null });
  });

  it('place une cible sans aucune donnée en fin de liste, sans score', async () => {
    await importer(`${ENTETE}\n666666666,Zeta,Horus,,,,,`).expect(201);
    const { body } = await horus().get('/api/cibles').expect(200);
    expect(body.at(-1)).toMatchObject({ nom: 'Zeta', score: null, completude: 0 });
  });

  it("rejoue un ancien calcul à l'identique après un changement de poids et de données", async () => {
    const avant = (await strong().get('/api/cibles/222222222')).body;

    await strong().patch('/api/parametres/naf').send({ poids: 60 }).expect(200);
    await importer(
      `${ENTETE}\n222222222,Beta Conseil,Strong,900000,50,7022Z,Grand Est,`,
      strong(),
    ).expect(201);
    const apres = (await strong().get('/api/cibles/222222222')).body;
    expect(apres.score).not.toBe(avant.score);

    const { body } = await strong()
      .post(`/api/cibles/222222222/calculs/${avant.calculId}/rejeu`)
      .expect(200);
    expect(body.identique).toBe(true);
    expect(body.rejoue).toMatchObject({ score: avant.score, completude: avant.completude });
  });

  it('signale aux deux entités les scores calculés avec une ancienne grille', async () => {
    await horus().patch('/api/parametres/naf').send({ poids: 60 }).expect(200);
    const perimes = async (api: ReturnType<typeof horus>) =>
      (await api.get('/api/cibles')).body.map((c: { perime: boolean }) => c.perime);

    expect(await perimes(strong())).toEqual([true, true]);
    await horus().post('/api/cibles/recalcul').expect(200);
    expect(await perimes(horus())).toEqual([false, false, false]);
    expect(await perimes(strong())).toEqual([true, true]);
  });

  it('applique un nouveau poids au recalcul et conserve le calcul précédent', async () => {
    await strong().patch('/api/parametres/naf').send({ poids: 60 }).expect(200);
    const { body } = await strong().post('/api/cibles/222222222/recalcul').expect(200);
    expect(body.score).toBeCloseTo(3500 / 95, 10);

    const historique = (await strong().get('/api/cibles/222222222/calculs').expect(200)).body;
    expect(historique).toHaveLength(2);
    expect(historique[1].score).toBeCloseTo(3500 / 60, 10);
  });

  it("n'importe rien si une seule ligne est invalide", async () => {
    const { body } = await importer(
      `${ENTETE}\n777777777,Valide,Horus,,,,,\n888888888,Cassée,Horus,abc,,,,`,
    ).expect(400);
    expect(body.erreurs).toEqual(['Ligne 3 : chiffre_affaires invalide (« abc »)']);
    await horus().get('/api/cibles/777777777').expect(404);
  });

  it.each([
    [{ poids: -1 }],
    [{ poids: null }],
    [{ poids: '30' }],
    [{}],
    [{ inconnu: 1 }],
    [{ regle: { type: 'intervalle', min: 1, max: 2 } }],
  ])('refuse un paramètre invalide : %j', async (corps) => {
    await horus().patch('/api/parametres/naf').send(corps).expect(400);
  });

  it('répond 404 pour une cible, un critère ou un calcul inexistant', async () => {
    await horus().get('/api/cibles/000000000').expect(404);
    await horus().patch('/api/parametres/absent').send({ poids: 1 }).expect(404);
    const alpha = (await horus().get('/api/cibles/111111111')).body;
    await horus().post(`/api/cibles/444444444/calculs/${alpha.calculId}/rejeu`).expect(404);
  });

  it('publie la documentation OpenAPI des opérations demandées', async () => {
    const { body } = await request(app.getHttpServer()).get('/api/docs-json').expect(200);
    expect(Object.keys(body.paths)).toEqual(
      expect.arrayContaining([
        '/api/cibles',
        '/api/cibles/{siren}/enrichissement',
        '/api/cibles/{siren}/recalcul',
        '/api/parametres/{cle}',
      ]),
    );
  });
});
