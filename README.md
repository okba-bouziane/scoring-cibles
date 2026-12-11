# Scoring de cibles d'acquisition

**Français** · [English](README.en.md)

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

### Repartir de zéro

```bash
docker compose down -v
```

La base est vidée ; au prochain lancement, le CSV est de nouveau importé.

## Organisation du code

| Dossier | Contenu |
| --- | --- |
| `backend/src/notation` | Moteur de notation (fonction pure), paramètres, calculs enregistrés |
| `backend/src/cibles` | Import CSV, cibles, contrôle par entité, enrichissement |
| `backend/src/acces` | Jetons fixes et utilisateurs fictifs |
| `backend/src/registre` | Client du registre, qui transforme toute panne en résultat |
| `backend/src/base` | Migrations PostgreSQL |
| `registre` | Registre fictif, sans dépendance |
| `frontend` | Next.js, shadcn/ui, français et anglais |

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

Les mêmes vérifications tournent sur GitHub Actions à chaque push (`.github/workflows/tests.yml`), avec un PostgreSQL de service.

## Choix

### Notation

- **Le moteur de notation est une fonction pure** (`backend/src/notation/moteur.ts`). Il ne lit ni la base ni l'horloge, ce qui rend le rejeu fiable et les tests simples.
- **Chaque calcul enregistre ses entrées et ses paramètres.** Une ligne de `calcul` n'est jamais modifiée. Le rejeu n'utilise que ce qu'elle contient, puis compare le résultat à celui d'origine.
- **Sans aucun critère connu, le score est `null`, pas 0.** Un 0 voudrait dire que rien ne correspond. Ces cibles sont classées en dernier.
- **Les scores sont stockés sans arrondi** et arrondis seulement à l'affichage.
- **Modifier un poids ne recalcule rien automatiquement.** Les scores restent ceux du dernier calcul, jusqu'à un recalcul explicite. En attendant, un score calculé avec une ancienne grille est signalé (`perime`), y compris à l'autre entité, puisque la grille est commune.
- **La grille de notation est commune au groupe.** L'énoncé ne cloisonne que les cibles. Un poids modifié par Horus s'applique donc aussi à Strong, au prochain recalcul de ses cibles.

### Import et permissions

- **Un import est accepté en entier ou refusé en entier**, avec la liste des erreurs par ligne.
- **L'entité vient du jeton, jamais de la requête.** Toute route qui vise une cible passe par le même contrôle : 403 si elle appartient à une autre entité, 404 si elle n'existe pas.
- **Un import n'accepte que les lignes de l'entité de l'utilisateur.** Les autres sont ignorées et comptées dans la réponse, car le fichier fourni mélange les deux entités. Un import ne peut pas non plus faire passer une cible existante d'une entité à l'autre.

### Registre externe

- **Une panne du registre est un résultat, pas une erreur.** Délai dépassé (2 s), connexion refusée, erreur HTTP ou réponse invalide : l'API répond normalement et marque les critères concernés indisponibles. Ils le restent jusqu'au prochain enrichissement réussi.
- **« Entreprise absente du registre » n'est pas une panne.** Le critère reste alors inconnu.
- **L'appel au registre se fait hors transaction.** La cible est ensuite relue sous verrou, pour ne compléter que les champs encore vides si un import est passé entre-temps.
- **Un nouvel import n'efface pas une valeur du registre** si la cellule du CSV est vide. Si elle est remplie, le CSV l'emporte.

### Frontend

- **Le frontend appelle l'API à travers une route Next.js** (`frontend/app/api/[...chemin]/route.ts`). Le navigateur ne parle qu'à une seule origine, sans CORS, et l'adresse du backend se règle au lancement.
- **Le profil des critères** montre chaque critère sous forme de segment, large comme son poids et coloré selon son statut. Inconnu et indisponible ont aussi un motif, pour ne pas dépendre de la seule couleur.
- **L'interface utilise shadcn/ui** (Radix et Tailwind CSS). Les composants sont copiés dans `frontend/components/ui`, ce qui permet de les adapter librement.
- **Le français et l'anglais** sont gérés par un dictionnaire typé (`frontend/lib/i18n.ts`) : TypeScript refuse une traduction manquante, et un test vérifie que les deux langues ont les mêmes clés. Les messages d'erreur renvoyés par l'API restent en français.
- **Changer de langue ne déplace rien à l'écran.** Chaque texte réserve la place de sa traduction la plus longue (`frontend/components/Texte.tsx`).

## Avec plus de temps

- **Une vraie authentification** (OpenID Connect) avec des rôles : lecture seule, analyste, administrateur de la grille. Aujourd'hui, tout utilisateur peut modifier les poids de tout le groupe.
- **Un journal des modifications de la grille** : qui a changé quel poids, quand, et pourquoi.
- **Une grille par entité ou par mandat**, si le métier le demande. Le modèle s'y prête : chaque calcul garde déjà sa propre copie des paramètres.
- **Un verrou optimiste sur les paramètres**, pour que deux personnes qui modifient la grille en même temps ne s'écrasent pas.
- **La pagination et le tri côté serveur** de la liste, au-delà de quelques milliers de cibles.
- **Des tests de bout en bout du frontend** avec Playwright, dont un test sur la panne du registre vue depuis l'interface.
- **Un client TypeScript généré depuis l'OpenAPI**, pour que le frontend ne réécrive plus les types de l'API à la main.
- **Des codes d'erreur dans l'API**, que le frontend traduirait au lieu d'afficher le message français.
- **Un import asynchrone** pour les gros fichiers, avec un rapport consultable.

## Questions bonus

### Enrichir 50 000 cibles sans bloquer l'API ni dépasser les limites de la source

Je sortirais l'enrichissement de la requête HTTP.

1. **Une demande crée un lot, et l'API répond tout de suite** (`202 Accepted` avec l'identifiant du lot). Le lot ne retient que les cibles qui ont des champs vides : inutile d'interroger le registre pour les autres.
2. **Une file de tâches persistante** (pg-boss sur le PostgreSQL existant, ou BullMQ avec Redis) reçoit une tâche par cible. La clé de la tâche est le SIREN : relancer le lot ne crée pas de doublon.
3. **Des workers séparés de l'API** consomment la file. L'API reste réactive, et on ajuste le nombre de workers sans toucher au reste.
4. **Un limiteur de débit partagé** (seau à jetons) aligne le rythme sur le quota de la source, par exemple 10 requêtes par seconde au total, quel que soit le nombre de workers. Un `429` ou un en-tête `Retry-After` ralentit tout le monde.
5. **Les erreurs passagères sont réessayées** avec un délai croissant et aléatoire. Au-delà d'un nombre d'essais, la cible reste « indisponible », comme aujourd'hui.
6. **Un disjoncteur** suspend les appels quand la source est en panne générale, au lieu de consommer des essais pour rien, puis teste la reprise de temps en temps.
7. **Les scores sont recalculés par paquets** à mesure que les réponses arrivent, et chaque calcul reste enregistré avec ses entrées.
8. **Le lot expose son avancement** (traitées, complétées, absentes, en panne), que l'interface affiche.

Avec un quota de 10 requêtes par seconde, 50 000 cibles prennent environ 1 h 23. C'est acceptable pour une tâche de fond, pas pour une requête HTTP.

### Intégrer une classification par IA sans fausser le score avant validation humaine

La sortie de l'IA serait une **proposition**, jamais une donnée de la cible.

1. **Une table séparée de propositions** : cible, critère (ici le code NAF), valeur proposée, modèle et version, indice de confiance, extrait du site qui justifie la proposition, date, et statut (`en_attente`, `validee`, `rejetee`).
2. **Le moteur de notation ne lit jamais cette table.** Tant qu'une proposition n'est pas validée, le critère garde sa valeur actuelle ou reste inconnu, et le score ne bouge pas.
3. **L'interface affiche la proposition à côté du critère**, clairement marquée comme non validée, avec les boutons « Valider » et « Rejeter ». On peut aussi montrer un score simulé (« 72 % si la proposition est validée »), mais à part et sans le mélanger au score officiel.
4. **La validation copie la valeur dans la cible**, avec l'origine `ia_validee`, le nom de la personne qui a validé et la date, puis lance un recalcul enregistré comme les autres. Le rejeu montre donc d'où venait la valeur.
5. **Une valeur déjà connue n'est pas remplacée** sans une action explicite, comme pour le registre.
6. **Le taux d'acceptation des propositions est suivi** par modèle et par version, pour savoir si l'IA mérite d'être utilisée et pour repérer une dégradation.
