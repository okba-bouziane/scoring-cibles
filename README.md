# Scoring de cibles d'acquisition

Note des entreprises candidates au rachat selon des critères pondérés, en distinguant une donnée **inconnue** d'une donnée qui **ne correspond pas**. Toutes les données sont fictives.

## Lancer le projet

```bash
docker compose up --build
```

L'application s'ouvre sur http://localhost:3000. Les sélecteurs en haut à droite changent d'utilisateur (Horus ou Strong) et de langue (français ou anglais).

L'API répond sur http://localhost:3001/api et sa documentation Swagger sur http://localhost:3001/api/docs. Au premier démarrage, les tables sont créées et `backend/data/cibles.csv` est importé et noté.

Toutes les routes demandent un jeton fixe, qui détermine l'entité de l'utilisateur :

| Utilisateur | En-tête |
| --- | --- |
| Horus | `Authorization: Bearer jeton-horus` |
| Strong | `Authorization: Bearer jeton-strong` |

| Méthode | Route | Rôle |
| --- | --- | --- |
| GET | `/api/cibles` | Cibles triées par score, avec complétude |
| GET | `/api/cibles/:siren` | Détail critère par critère, avec l'origine des valeurs |
| POST | `/api/cibles/import` | Importer un CSV (champ `fichier`) |
| POST | `/api/cibles/recalcul` | Recalculer toutes les cibles |
| POST | `/api/cibles/:siren/recalcul` | Recalculer une cible |
| POST | `/api/cibles/:siren/enrichissement` | Compléter les données vides depuis le registre |
| GET | `/api/cibles/:siren/calculs` | Historique des calculs |
| POST | `/api/cibles/:siren/calculs/:id/rejeu` | Rejouer un ancien calcul |
| GET | `/api/parametres` | Poids et règles en vigueur |
| PATCH | `/api/parametres/:cle` | Modifier un poids ou une règle |

### Simuler une panne du registre

```bash
# Panne totale, puis retour à la normale
curl -X PUT "http://localhost:3002/panne?taux=1"
curl -X PUT "http://localhost:3002/panne?taux=0"
```

Une valeur intermédiaire rend la panne aléatoire : `0.3` fait échouer environ 30 % des requêtes. Pour fixer ce taux dès le démarrage : `TAUX_PANNE=0.3 docker compose up --build`. Arrêter le service (`docker compose stop registre`) produit le même résultat.

## Tests

Il faut Node 24 ou plus. Les tests de bout en bout utilisent une base séparée, `cibles_test`, sur le PostgreSQL du projet.

```bash
docker compose up -d db
cd backend
npm ci
npm test
npm run test:e2e

cd ../registre
npm test

cd ../frontend
npm ci
npm test
```

## Choix

- **Le moteur de notation est une fonction pure** (`backend/src/notation/moteur.ts`). Il ne lit ni la base ni l'horloge, ce qui rend le rejeu fiable et les tests simples.
- **Chaque calcul enregistre ses entrées et ses paramètres.** Une ligne de `calcul` n'est jamais modifiée. Le rejeu n'utilise que ce qu'elle contient, puis compare le résultat à celui d'origine.
- **Sans aucun critère connu, le score est `null`, pas 0.** Un 0 voudrait dire que rien ne correspond. Ces cibles sont classées en dernier.
- **Les scores sont stockés sans arrondi** et arrondis seulement à l'affichage.
- **Modifier un poids ne recalcule rien automatiquement.** Les scores affichés restent ceux du dernier calcul, jusqu'à un recalcul explicite.
- **Un import est accepté en entier ou refusé en entier**, avec la liste des erreurs par ligne.
- **L'entité vient du jeton, jamais de la requête.** Toute route qui vise une cible passe par le même contrôle : 403 si elle appartient à une autre entité, 404 si elle n'existe pas.
- **Un import n'accepte que les lignes de l'entité de l'utilisateur.** Les autres sont ignorées et comptées dans la réponse, car le fichier fourni mélange les deux entités.
- **La grille de notation est commune au groupe.** L'énoncé ne cloisonne que les cibles. Un poids modifié par Horus s'applique donc aussi à Strong, au prochain recalcul de ses cibles.
- **Une panne du registre est un résultat, pas une erreur.** Délai dépassé (2 s), connexion refusée, erreur HTTP ou réponse invalide : l'API répond normalement et marque les critères concernés indisponibles. Ils le restent jusqu'au prochain enrichissement réussi.
- **« Entreprise absente du registre » n'est pas une panne.** Le critère reste alors inconnu.
- **Un nouvel import n'efface pas une valeur du registre** si la cellule du CSV est vide. Si elle est remplie, le CSV l'emporte.
- **Le frontend appelle l'API à travers une route Next.js** (`frontend/app/api/[...chemin]/route.ts`). Le navigateur ne parle qu'à une seule origine, sans CORS, et l'adresse du backend se règle au lancement.
- **Le profil des critères** montre chaque critère sous forme de segment, large comme son poids et coloré selon son statut. Inconnu et indisponible ont aussi un motif, pour ne pas dépendre de la seule couleur.
- **Un score calculé avec une ancienne grille est signalé** (`perime`), y compris à l'autre entité, puisque la grille est commune.
- **L'interface utilise shadcn/ui** (Radix et Tailwind CSS). Les composants sont copiés dans `frontend/components/ui`, ce qui permet de les adapter sans dépendre d'une bibliothèque fermée.
- **Le français et l'anglais** sont gérés par un simple dictionnaire typé (`frontend/lib/i18n.ts`) : TypeScript refuse une traduction manquante, et un test vérifie que les deux langues ont les mêmes clés. Les messages d'erreur renvoyés par l'API restent en français.
