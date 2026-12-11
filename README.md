# Scoring de cibles d'acquisition

Note des entreprises candidates au rachat selon des critères pondérés, en distinguant une donnée **inconnue** d'une donnée qui **ne correspond pas**. Toutes les données sont fictives.

## Lancer le projet

```bash
docker compose up --build
```

L'API répond sur http://localhost:3001/api. Au premier démarrage, les tables sont créées et `backend/data/cibles.csv` est importé et noté.

| Méthode | Route | Rôle |
| --- | --- | --- |
| GET | `/api/cibles` | Cibles triées par score, avec complétude |
| GET | `/api/cibles/:siren` | Détail critère par critère, avec l'origine des valeurs |
| POST | `/api/cibles/import` | Importer un CSV (champ `fichier`) |
| POST | `/api/cibles/recalcul` | Recalculer toutes les cibles |
| POST | `/api/cibles/:siren/recalcul` | Recalculer une cible |
| GET | `/api/cibles/:siren/calculs` | Historique des calculs |
| POST | `/api/cibles/:siren/calculs/:id/rejeu` | Rejouer un ancien calcul |
| GET | `/api/parametres` | Poids et règles en vigueur |
| PATCH | `/api/parametres/:cle` | Modifier un poids ou une règle |

## Tests

Il faut Node 24 ou plus. Les tests de bout en bout utilisent une base séparée, `cibles_test`, sur le PostgreSQL du projet.

```bash
docker compose up -d db
cd backend
npm ci
npm test
npm run test:e2e
```

## Choix

- **Le moteur de notation est une fonction pure** (`backend/src/notation/moteur.ts`). Il ne lit ni la base ni l'horloge, ce qui rend le rejeu fiable et les tests simples.
- **Chaque calcul enregistre ses entrées et ses paramètres.** Une ligne de `calcul` n'est jamais modifiée. Le rejeu n'utilise que ce qu'elle contient, puis compare le résultat à celui d'origine.
- **Sans aucun critère connu, le score est `null`, pas 0.** Un 0 voudrait dire que rien ne correspond. Ces cibles sont classées en dernier.
- **Les scores sont stockés sans arrondi** et arrondis seulement à l'affichage.
- **Modifier un poids ne recalcule rien automatiquement.** Les scores affichés restent ceux du dernier calcul, jusqu'à un recalcul explicite.
- **Un import est accepté en entier ou refusé en entier**, avec la liste des erreurs par ligne.
