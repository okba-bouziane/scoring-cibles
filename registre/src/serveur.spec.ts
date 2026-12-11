import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { creerServeur } from "./serveur.ts";

const serveur = creerServeur({ tauxPanne: 0 });
let base: string;

before(async () => {
  await new Promise<void>((pret) => serveur.listen(0, pret));
  base = `http://localhost:${(serveur.address() as AddressInfo).port}`;
});
after(() => serveur.close());

test("renvoie l'effectif et le résultat net", async () => {
  const reponse = await fetch(`${base}/registre/444444444`);
  assert.equal(reponse.status, 200);
  assert.deepEqual(await reponse.json(), {
    siren: "444444444",
    effectif: 18,
    resultat_net: 61000,
  });
});

test("répond 404 pour une entreprise inconnue", async () => {
  assert.equal((await fetch(`${base}/registre/999999999`)).status, 404);
});

test("tombe en panne puis revient à la demande", async () => {
  await fetch(`${base}/panne?taux=1`, { method: "PUT" });
  assert.equal((await fetch(`${base}/registre/444444444`)).status, 503);
  await fetch(`${base}/panne?taux=0`, { method: "PUT" });
  assert.equal((await fetch(`${base}/registre/444444444`)).status, 200);
});

test("refuse un taux invalide", async () => {
  for (const taux of ["2", "-1", "abc", ""]) {
    assert.equal(
      (await fetch(`${base}/panne?taux=${taux}`, { method: "PUT" })).status,
      400,
    );
  }
});
