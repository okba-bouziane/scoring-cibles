# Acquisition target scoring

[Français](README.md) · **English**

Scores companies that are candidates for acquisition against weighted criteria, and keeps **unknown** data apart from data that **does not match**. All data is fictional.

## Running the project

```bash
docker compose up --build
```

The app opens at http://localhost:3000. The switches at the top right change the user (Horus or Strong) and the language (French or English).

The API answers at http://localhost:3001/api, with its Swagger documentation at http://localhost:3001/api/docs. On first start, the tables are created and `backend/data/cibles.csv` is imported and scored.

Every route requires a fixed token, which sets the user's entity:

| User | Header |
| --- | --- |
| Horus | `Authorization: Bearer jeton-horus` |
| Strong | `Authorization: Bearer jeton-strong` |

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/cibles` | Targets sorted by score, with completeness |
| GET | `/api/cibles/:siren` | Criterion-by-criterion detail, with where each value came from |
| POST | `/api/cibles/import` | Import a CSV (`fichier` field) |
| POST | `/api/cibles/recalcul` | Recalculate all targets |
| POST | `/api/cibles/:siren/recalcul` | Recalculate one target |
| POST | `/api/cibles/:siren/enrichissement` | Fill in empty data from the registry |
| GET | `/api/cibles/:siren/calculs` | Calculation history |
| POST | `/api/cibles/:siren/calculs/:id/rejeu` | Replay a past calculation |
| GET | `/api/parametres` | Current weights and rules |
| PATCH | `/api/parametres/:cle` | Change a weight or a rule |

Routes and fields keep the French names of the brief (`cibles` = targets, `parametres` = scoring parameters, `enrichissement` = enrichment, `rejeu` = replay).

### Simulating a registry outage

```bash
# Full outage, then back to normal
curl -X PUT "http://localhost:3002/panne?taux=1"
curl -X PUT "http://localhost:3002/panne?taux=0"
```

A value in between makes the outage random: `0.3` fails about 30% of requests. To set this rate at startup: `TAUX_PANNE=0.3 docker compose up --build`. Stopping the service (`docker compose stop registre`) has the same effect.

### Starting from scratch

```bash
docker compose down -v
```

The database is emptied; on the next start, the CSV is imported again.

## Code layout

| Folder | Contents |
| --- | --- |
| `backend/src/notation` | Scoring engine (pure function), parameters, recorded calculations |
| `backend/src/cibles` | CSV import, targets, entity checks, enrichment |
| `backend/src/acces` | Fixed tokens and fictional users |
| `backend/src/registre` | Registry client, which turns any outage into a result |
| `backend/src/base` | PostgreSQL migrations |
| `registre` | Fictional registry, with no dependencies |
| `frontend` | Next.js, shadcn/ui, French and English |

## Tests

Node 24 or later is required. The end-to-end tests use a separate database, `cibles_test`, on the project's PostgreSQL.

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

The same checks run on GitHub Actions on every push (`.github/workflows/tests.yml`), with a PostgreSQL service.

## Choices

### Scoring

- **The scoring engine is a pure function** (`backend/src/notation/moteur.ts`). It reads neither the database nor the clock, which makes replay reliable and tests simple.
- **Every calculation records its inputs and its parameters.** A `calcul` row is never changed. Replay uses only what it holds, then compares the result with the original.
- **With no known criterion, the score is `null`, not 0.** A 0 would mean nothing matches. These targets are listed last.
- **Scores are stored unrounded** and rounded only for display.
- **Changing a weight does not recalculate anything on its own.** Scores stay those of the last calculation until an explicit recalculation. Meanwhile, a score calculated with an older grid is flagged (`perime`), for the other entity too, since the grid is shared.
- **The scoring grid is shared by the whole group.** The brief only separates targets by entity. A weight changed by Horus therefore also applies to Strong, at the next recalculation of its targets.

### Import and permissions

- **An import is accepted or rejected as a whole**, with the list of errors per line.
- **The entity comes from the token, never from the request.** Every route that targets a company goes through the same check: 403 if it belongs to another entity, 404 if it does not exist.
- **An import only accepts the lines of the user's entity.** Others are skipped and counted in the response, because the supplied file mixes both entities. An import cannot move an existing target from one entity to another either.

### External registry

- **A registry outage is a result, not an error.** Timeout (2 s), refused connection, HTTP error or invalid response: the API answers normally and marks the affected criteria as unavailable. They stay so until the next successful enrichment.
- **"Company not in the registry" is not an outage.** The criterion then stays unknown.
- **The registry call happens outside the transaction.** The target is then read again under a lock, so only fields that are still empty get filled if an import ran in the meantime.
- **A new import does not erase a value from the registry** when the CSV cell is empty. When the cell is filled, the CSV wins.

### Frontend

- **The frontend calls the API through a Next.js route** (`frontend/app/api/[...chemin]/route.ts`). The browser talks to a single origin, with no CORS, and the backend address is set at startup.
- **The criteria profile** shows each criterion as a segment, as wide as its weight and coloured by its status. Unknown and unavailable also carry a pattern, so colour is never the only signal.
- **The interface uses shadcn/ui** (Radix and Tailwind CSS). The components are copied into `frontend/components/ui`, so they can be adapted freely.
- **French and English** come from a typed dictionary (`frontend/lib/i18n.ts`): TypeScript rejects a missing translation, and a test checks that both languages have the same keys. Error messages returned by the API stay in French.
- **Switching language moves nothing on screen.** Each text reserves the space of its longest translation (`frontend/components/Texte.tsx`).

## With more time

- **Real authentication** (OpenID Connect) with roles: read-only, analyst, grid administrator. Today, any user can change the weights for the whole group.
- **A log of grid changes**: who changed which weight, when, and why.
- **A grid per entity or per mandate**, if the business needs it. The model allows it: each calculation already keeps its own copy of the parameters.
- **Optimistic locking on parameters**, so two people editing the grid at the same time do not overwrite each other.
- **Server-side pagination and sorting** of the list, beyond a few thousand targets.
- **End-to-end frontend tests** with Playwright, including a registry outage seen from the interface.
- **A TypeScript client generated from the OpenAPI spec**, so the frontend no longer rewrites the API types by hand.
- **Error codes in the API**, which the frontend would translate instead of showing the French message.
- **Asynchronous import** for large files, with a report to consult.

## Bonus questions

### Enriching 50,000 targets without blocking the API or exceeding the source's limits

I would take enrichment out of the HTTP request.

1. **A request creates a batch, and the API answers right away** (`202 Accepted` with the batch ID). The batch keeps only targets with empty fields: there is no point calling the registry for the others.
2. **A persistent job queue** (pg-boss on the existing PostgreSQL, or BullMQ with Redis) gets one job per target. The job key is the SIREN: rerunning the batch creates no duplicates.
3. **Workers separate from the API** consume the queue. The API stays responsive, and the number of workers can change without touching the rest.
4. **A shared rate limiter** (token bucket) matches the source's quota, for example 10 requests per second in total, whatever the number of workers. A `429` or a `Retry-After` header slows everyone down.
5. **Transient errors are retried** with an increasing, randomised delay. After a set number of attempts, the target stays "unavailable", as it does today.
6. **A circuit breaker** pauses calls when the source is down altogether, instead of using up attempts for nothing, then checks for recovery from time to time.
7. **Scores are recalculated in batches** as answers arrive, and each calculation is still recorded with its inputs.
8. **The batch exposes its progress** (processed, filled in, not found, outage), which the interface shows.

With a quota of 10 requests per second, 50,000 targets take about 1 h 23 min. That is fine for a background job, not for an HTTP request.

### Bringing in an AI classification without skewing the score before human review

The AI's output would be a **proposal**, never data on the target.

1. **A separate proposals table**: target, criterion (here the NAF code), proposed value, model and version, confidence, the excerpt from the website that supports the proposal, date, and status (`en_attente`, `validee`, `rejetee`: pending, approved, rejected).
2. **The scoring engine never reads this table.** Until a proposal is approved, the criterion keeps its current value or stays unknown, and the score does not move.
3. **The interface shows the proposal next to the criterion**, clearly marked as not approved, with "Approve" and "Reject" buttons. It can also show a simulated score ("72% if the proposal is approved"), but separately, never mixed with the official score.
4. **Approval copies the value into the target**, with the origin `ia_validee`, the name of the approver and the date, then triggers a recalculation recorded like any other. Replay therefore shows where the value came from.
5. **A value that is already known is not replaced** without an explicit action, as with the registry.
6. **The approval rate of proposals is tracked** per model and version, to know whether the AI is worth using and to spot any decline.
