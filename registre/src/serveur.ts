import { createServer, type Server } from "node:http";
import { ENTREPRISES } from "./entreprises.ts";

export interface Options {
  /** Probabilité de panne de chaque requête, entre 0 et 1. */
  tauxPanne: number;
}

/**
 * GET /registre/{siren}      effectif et résultat net, 404 si l'entreprise est inconnue
 * PUT /panne?taux=0..1       règle la probabilité de panne sans redémarrer
 */
export function creerServeur({ tauxPanne }: Options): Server {
  let taux = tauxPanne;

  return createServer((requete, reponse) => {
    const repondre = (statut: number, corps: object) =>
      reponse
        .writeHead(statut, {
          "content-type": "application/json; charset=utf-8",
        })
        .end(JSON.stringify(corps));

    const url = new URL(requete.url ?? "/", "http://registre");

    if (requete.method === "PUT" && url.pathname === "/panne") {
      const demande = Number(url.searchParams.get("taux") || NaN);
      if (!(demande >= 0 && demande <= 1)) {
        return repondre(400, {
          message: "taux doit être compris entre 0 et 1",
        });
      }
      taux = demande;
      return repondre(200, { taux });
    }

    const siren = /^\/registre\/(\d{9})$/.exec(url.pathname)?.[1];
    if (requete.method !== "GET" || !siren)
      return repondre(404, { message: "Route inconnue" });
    if (Math.random() < taux)
      return repondre(503, { message: "Registre en panne" });

    const entreprise = ENTREPRISES[siren];
    if (!entreprise) return repondre(404, { message: "Entreprise inconnue" });
    return repondre(200, { siren, ...entreprise });
  });
}
