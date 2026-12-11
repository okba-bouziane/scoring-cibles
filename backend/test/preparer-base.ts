import { Client } from 'pg';

/** Repart d'une base de test vide à chaque exécution, sans toucher à la base de l'application. */
export default async function preparerBase() {
  const url = new URL(
    process.env.TEST_DATABASE_URL ?? 'postgres://cibles:cibles@localhost:5433/cibles_test',
  );
  process.env.DATABASE_URL = url.href;
  // Port fermé : un test qui a besoin du registre démarre le sien.
  process.env.REGISTRE_URL = 'http://localhost:1';

  const nom = url.pathname.slice(1);
  if (!/^\w+_test$/.test(nom))
    throw new Error(`Base de test attendue en « _test », reçu « ${nom} »`);

  const admin = new URL(url);
  admin.pathname = '/postgres';
  const client = new Client({ connectionString: admin.href });
  await client.connect();
  await client.query(`DROP DATABASE IF EXISTS ${nom} WITH (FORCE)`);
  await client.query(`CREATE DATABASE ${nom}`);
  await client.end();
}
