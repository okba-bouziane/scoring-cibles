import { creerServeur } from "./serveur.ts";

const port = Number(process.env.PORT ?? 3002);
const tauxPanne = Number(process.env.TAUX_PANNE ?? 0);

const serveur = creerServeur({ tauxPanne });
serveur.listen(port, () =>
  console.log(
    `Registre fictif sur le port ${port}, taux de panne ${tauxPanne}`,
  ),
);

process.on("SIGTERM", () => serveur.close(() => process.exit(0)));
