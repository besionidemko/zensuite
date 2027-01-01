# Architecture

ZenSuite is one web app, one API and one background worker, sharing PostgreSQL, Redis and S3-compatible file storage.

```mermaid
flowchart LR
  browser[Browser] --> web[web: nginx]
  web -- /api --> api[api: Fastify]
  api --> postgres[(PostgreSQL)]
  api --> redis[(Redis)]
  worker[worker: BullMQ] --> redis
  worker --> postgres
  api --> identity[Google, Microsoft]
  api --> storage[(File storage)]
  worker --> storage
  browser -- files --> storage
```

The browser talks to one origin, and to file storage with signed addresses. nginx serves the web app and passes `/api` on; `/metrics` and `/health` stay inside the cluster.

## Packages

| Package                 | Responsibility                                                  | May import                        |
| ----------------------- | --------------------------------------------------------------- | --------------------------------- |
| `apps/web`              | React interface                                                 | contracts, ui                     |
| `apps/api`              | HTTP: validation, sessions, routes                              | contracts, core, db, integrations |
| `apps/worker`           | Scheduled and background jobs                                   | contracts, core, db, integrations |
| `packages/core`         | Every business rule and permission; no web or queue framework   | contracts, db                     |
| `packages/db`           | Schema, SQL migrations, sample data                             | contracts                         |
| `packages/integrations` | Clients for other services, with fakes for tests; live messages | contracts                         |
| `packages/contracts`    | Zod schemas and types that the API and web app share            | nothing                           |
| `packages/ui`           | Design tokens and components                                    | nothing                           |
| `packages/config`       | TypeScript, ESLint, bundling and import rules                   | nothing                           |

`pnpm lint` fails when an import breaks this table. The rules are in `packages/config/dependency-cruiser.cjs`.

## How a request is handled

1. The API checks the origin, the rate limit and the session cookie. Only a hash of the session token is stored.
2. The route validates the input against its schema in `contracts`.
3. A function in `core` checks the permission, applies the change and writes the audit entry in one transaction.
4. The answer is checked against its schema, so fields that are not in the contract never leave the server.

Errors from `core` carry a code. The web app translates the code; it never shows the server's text.

## How changes reach other browsers

1. A function in `core` collects events while its transaction runs. The API or the worker publishes them to Redis after the commit, so nobody hears about a change that was undone.
2. Every API process listens to Redis and passes an event to the WebSocket connections of people who may see the project. Losing access or a session takes effect on open connections at once.
3. The web app puts the changed task into every list it holds. It asks the server again only for lists whose filters it cannot decide itself, at most once a second.
4. After a lost connection, everything on screen is loaded again, because messages may have been missed.

Every task has a version. An edit names the version it started from, and an older one is refused. The web app sends only the fields that changed and saves changes to a task one after another.

## The order of tasks

Each task has a rank, a short text that sorts between its neighbours. Moving a task changes one row. The board, the backlog and the list share this order.

## Recorded time

Time is stored in whole minutes on plain dates. A timer is stored with its start as an instant, so closing the browser does not stop it. When it ends, it becomes one entry for each day it ran, in the time zone of the person.

Every entry belongs to a week of one person. Once a week is submitted or approved, a trigger refuses every change to its entries. Only an approved correction opens that lock, within its own transaction.

Reports are built by the same functions for the screen and for files, so their totals cannot differ. The worker makes large files and removes old ones.

## Search

PostgreSQL searches titles, descriptions, comments, projects and people, and an unfinished word finds every word that starts with it. When few tasks match, misspelled words are matched to the most similar words used in any task, which a trigger collects. Only a limited number of matches is ranked, always including those among the newest tasks. Results are limited to visible projects inside the query itself.

## Building and releasing

Each server is bundled into one file, so production images hold Node.js, that file and the fonts for PDF files. They run as a user without privileges. Migrations are a separate image that runs before a release; a lock keeps two runs from overlapping.

Development sign-in is removed from the production bundle at build time. A test inspects the bundle to prove it.
