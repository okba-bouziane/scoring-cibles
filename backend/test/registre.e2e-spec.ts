import { createServer, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { configurerApp } from '../src/configurer-app.js';

const ENTETE = 'siren,nom,entite,chiffre_affaires,effectif,naf,region,resultat_net';
const DELTA = '444444444,Delta Info,Horus,800000,,6202A,Grand Est,';

type Critere = { cle: string; statut: string; origine: string | null; date: string | null };
const critere = (corps: { criteres: Critere[] }, cle: string) =>
  corps.criteres.find((c) => c.cle === cle);

describe('enrichissement depuis le registre', () => {
  let app: INestApplication<App>;
  let repondre: RequestListener;
  let appels = 0;

  const registre = createServer((req, res) => {
    appels++;
    repondre(req, res);
  });
  const json =
    (statut: number, corps: object): RequestListener =>
    (_req, res) =>
      void res.writeHead(statut, { 'content-type': 'application/json' }).end(JSON.stringify(corps));

  const enMarche = json(200, { siren: '444444444', effectif: 18, resultat_net: 61000 });
  const enPanne = json(503, { message: 'panne' });

  const horus = () => request.agent(app.getHttpServer()).auth('jeton-horus', { type: 'bearer' });
  const importer = (...lignes: string[]) =>
    horus()
      .post('/api/cibles/import')
      .attach('fichier', Buffer.from([ENTETE, ...lignes].join('\n')), 'cibles.csv')
      .expect(201);
  const enrichir = async () =>
    (await horus().post('/api/cibles/444444444/enrichissement').expect(200)).body;

  beforeAll(async () => {
    await new Promise<void>((pret) => registre.listen(0, pret));
    process.env.REGISTRE_URL = `http://localhost:${(registre.address() as AddressInfo).port}`;
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configurerApp(app);
    await app.init();
  });

  beforeEach(async () => {
    await app.get(DataSource).query('TRUNCATE cible CASCADE');
    await importer(DELTA);
    appels = 0;
    repondre = enMarche;
  });

  afterAll(async () => {
    await app?.close();
    registre.close();
  });

  it('complète les données vides avec leur origine et leur date', async () => {
    const corps = await enrichir();
    expect(corps).toMatchObject({
      registre: 'trouve',
      score: 100,
      completude: 100,
      incomplet: false,
    });
    expect(critere(corps, 'effectif')).toMatchObject({
      valeur: 18,
      origine: 'registre',
      date: expect.any(String),
    });
    expect(critere(corps, 'chiffre_affaires')?.origine).toBe('csv');
  });

  it('ne remplace jamais une valeur déjà connue', async () => {
    await importer('444444444,Delta Info,Horus,800000,7,6202A,Grand Est,');
    const corps = await enrichir();
    expect(critere(corps, 'effectif')).toMatchObject({ valeur: 7, origine: 'csv' });
    expect(critere(corps, 'resultat_net')).toMatchObject({ valeur: 61000, origine: 'registre' });
  });

  it("n'appelle pas le registre quand il n'y a rien à compléter", async () => {
    await importer('444444444,Delta Info,Horus,800000,7,6202A,Grand Est,0');
    expect((await enrichir()).registre).toBe('non_sollicite');
    expect(appels).toBe(0);
  });

  it.each<[string, () => RequestListener]>([
    ['une erreur 503', () => enPanne],
    ['une connexion coupée', () => (_req, res) => void res.destroy()],
    ['une réponse illisible', () => (_req, res) => void res.end('<html>')],
    ['une réponse inattendue', () => json(200, { effectif: 'douze' })],
    ['un effectif impossible', () => json(200, { effectif: -3, resultat_net: 1 })],
    ['une absence de réponse', () => () => undefined],
  ])('affiche indisponible, et non inconnu, après %s', async (_cas, panne) => {
    repondre = panne();
    const corps = await enrichir();

    expect(corps).toMatchObject({
      registre: 'panne',
      score: 100,
      completude: 70,
      incomplet: true,
      resume: '100 % calculé sur 70 % des critères (incomplet : registre indisponible)',
    });
    expect(critere(corps, 'effectif')?.statut).toBe('indisponible');
    expect(critere(corps, 'resultat_net')?.statut).toBe('indisponible');
  });

  it("laisse le reste de l'application fonctionner pendant une panne", async () => {
    repondre = enPanne;
    await enrichir();
    const { body } = await horus().get('/api/cibles').expect(200);
    expect(body[0]).toMatchObject({ siren: '444444444', incomplet: true });
    await horus().patch('/api/parametres/naf').send({ poids: 25 }).expect(200);
    const recalcule = (await horus().post('/api/cibles/444444444/recalcul').expect(200)).body;
    expect(critere(recalcule, 'effectif')?.statut).toBe('indisponible');
  });

  it('se rétablit au prochain enrichissement et rejoue quand même le calcul fait en panne', async () => {
    repondre = enPanne;
    const { calculId } = await enrichir();
    repondre = enMarche;
    expect(await enrichir()).toMatchObject({ completude: 100, incomplet: false });

    const { body } = await horus()
      .post(`/api/cibles/444444444/calculs/${calculId}/rejeu`)
      .expect(200);
    expect(body).toMatchObject({ identique: true, rejoue: { completude: 70 } });
  });

  it('laisse inconnu ce que le registre ne connaît pas', async () => {
    repondre = json(200, { effectif: 18, resultat_net: null });
    const partiel = await enrichir();
    expect(critere(partiel, 'resultat_net')?.statut).toBe('inconnu');

    await importer('444444444,Delta Info,Horus,800000,,6202A,Grand Est,');
    repondre = json(404, {});
    expect(await enrichir()).toMatchObject({ registre: 'absent', incomplet: false });
  });

  it("ne perd pas une valeur du registre lors d'un nouvel import avec la cellule vide", async () => {
    await enrichir();
    await importer(DELTA);
    const { body } = await horus().get('/api/cibles/444444444').expect(200);
    expect(critere(body, 'effectif')).toMatchObject({ valeur: 18, origine: 'registre' });
  });

  it("refuse d'enrichir la cible d'une autre entité, sans appeler le registre", async () => {
    await request(app.getHttpServer())
      .post('/api/cibles/444444444/enrichissement')
      .auth('jeton-strong', { type: 'bearer' })
      .expect(403);
    expect(appels).toBe(0);
  });
});
