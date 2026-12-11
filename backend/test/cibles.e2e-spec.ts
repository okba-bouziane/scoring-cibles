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
  const api = () => request(app.getHttpServer());
  const importer = (contenu: Buffer | string) =>
    api().post('/api/cibles/import').attach('fichier', Buffer.from(contenu), 'cibles.csv');

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configurerApp(app);
    await app.init();
  });

  beforeEach(async () => {
    await app.get(DataSource).query('TRUNCATE cible CASCADE');
    await api().patch('/api/parametres/naf').send({ poids: 25 }).expect(200);
    await importer(CSV).expect(201, { importees: 5, creees: 5, mises_a_jour: 0 });
  });

  afterAll(() => app?.close());

  it('liste les cibles triées par score, puis par complétude', async () => {
    const { body } = await api().get('/api/cibles').expect(200);
    expect(body.map((c: { nom: string; resume: string }) => [c.nom, c.resume])).toEqual([
      ['Alpha Logiciels', '100 % calculé sur 100 % des critères'],
      ['Delta Info', '100 % calculé sur 70 % des critères'],
      ['Epsilon Web', '63 % calculé sur 40 % des critères'],
      ['Beta Conseil', '58 % calculé sur 60 % des critères'],
      ['Gamma Data', '25 % calculé sur 100 % des critères'],
    ]);
  });

  it("détaille chaque critère avec l'origine de sa valeur", async () => {
    const { body } = await api().get('/api/cibles/444444444').expect(200);
    const parCle = Object.fromEntries(body.criteres.map((c: { cle: string }) => [c.cle, c]));
    expect(parCle.chiffre_affaires).toMatchObject({
      valeur: 800000,
      statut: 'correspond',
      origine: 'csv',
      date: expect.any(String),
    });
    expect(parCle.effectif).toMatchObject({ valeur: null, statut: 'inconnu', origine: null });
  });

  it('place une cible sans aucune donnée en fin de liste, sans score', async () => {
    await importer(`${ENTETE}\n666666666,Zeta,Horus,,,,,`).expect(201);
    const { body } = await api().get('/api/cibles').expect(200);
    expect(body.at(-1)).toMatchObject({ nom: 'Zeta', score: null, completude: 0 });
  });

  it("rejoue un ancien calcul à l'identique après un changement de poids et de données", async () => {
    const avant = (await api().get('/api/cibles/222222222')).body;

    await api().patch('/api/parametres/naf').send({ poids: 60 }).expect(200);
    await importer(`${ENTETE}\n222222222,Beta Conseil,Strong,900000,50,7022Z,Grand Est,`).expect(
      201,
    );
    const apres = (await api().get('/api/cibles/222222222')).body;
    expect(apres.score).not.toBe(avant.score);

    const { body } = await api()
      .post(`/api/cibles/222222222/calculs/${avant.calculId}/rejeu`)
      .expect(200);
    expect(body.identique).toBe(true);
    expect(body.rejoue).toMatchObject({ score: avant.score, completude: avant.completude });
  });

  it('applique un nouveau poids au recalcul et conserve le calcul précédent', async () => {
    await api().patch('/api/parametres/naf').send({ poids: 60 }).expect(200);
    const { body } = await api().post('/api/cibles/222222222/recalcul').expect(200);
    expect(body.score).toBeCloseTo(3500 / 95, 10);

    const historique = (await api().get('/api/cibles/222222222/calculs').expect(200)).body;
    expect(historique).toHaveLength(2);
    expect(historique[1].score).toBeCloseTo(3500 / 60, 10);
  });

  it("n'importe rien si une seule ligne est invalide", async () => {
    const { body } = await importer(
      `${ENTETE}\n777777777,Valide,Horus,,,,,\n888888888,Cassée,Horus,abc,,,,`,
    ).expect(400);
    expect(body.erreurs).toEqual(['Ligne 3 : chiffre_affaires invalide (« abc »)']);
    await api().get('/api/cibles/777777777').expect(404);
  });

  it.each([
    [{ poids: -1 }],
    [{ poids: null }],
    [{ poids: '30' }],
    [{}],
    [{ inconnu: 1 }],
    [{ regle: { type: 'intervalle', min: 1, max: 2 } }],
  ])('refuse un paramètre invalide : %j', async (corps) => {
    await api().patch('/api/parametres/naf').send(corps).expect(400);
  });

  it('répond 404 pour une cible, un critère ou un calcul inexistant', async () => {
    await api().get('/api/cibles/000000000').expect(404);
    await api().patch('/api/parametres/absent').send({ poids: 1 }).expect(404);
    const alpha = (await api().get('/api/cibles/111111111')).body;
    await api().post(`/api/cibles/222222222/calculs/${alpha.calculId}/rejeu`).expect(404);
  });
});
