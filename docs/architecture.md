# Architecture

ZenSuite is one web app, one API and one background worker, sharing PostgreSQL and Redis.

```mermaid
flowchart LR
  browser[Browser] --> web[web: nginx]
  web -- /api --> api[api: Fastify]
  api --> postgres[(PostgreSQL)]
  api --> redis[(Redis)]
  worker[worker: BullMQ] --> redis
  worker --> postgres
  api --> identity[Google, Microsoft]
```

The browser talks to one origin only. nginx serves the web app and passes `/api` on; `/metrics` and `/health` stay inside the cluster.

## Packages

| Package                 | Responsibility                                                | May import                        |
| ----------------------- | ------------------------------------------------------------- | --------------------------------- |
| `apps/web`              | React interface                                               | contracts, ui                     |
| `apps/api`              | HTTP: validation, sessions, routes                            | contracts, core, db, integrations |
| `apps/worker`           | Scheduled and background jobs                                 | contracts, core, db, integrations |
| `packages/core`         | Every business rule and permission; no web or queue framework | contracts, db                     |
| `packages/db`           | Schema, SQL migrations, sample data                           | contracts                         |
| `packages/integrations` | Clients for other companies' services, with fakes for tests   | contracts                         |
| `packages/contracts`    | Zod schemas and types that the API and web app share          | nothing                           |
| `packages/ui`           | Design tokens and components                                  | nothing                           |
| `packages/config`       | TypeScript, ESLint, bundling and import rules                 | nothing                           |

`pnpm lint` fails when an import breaks this table. The rules are in `packages/config/dependency-cruiser.cjs`.

## How a request is handled

1. The API checks the origin, the rate limit and the session cookie. Only a hash of the session token is stored.
2. The route validates the input against its schema in `contracts`.
3. A function in `core` checks the permission, applies the change and writes the audit entry in one transaction.
4. The answer is checked against its schema, so fields that are not in the contract never leave the server.

Errors from `core` carry a code. The web app translates the code; it never shows the server's text.

## Building and releasing

Each server is bundled into one file, so production images hold Node.js and that file. They run as a user without privileges. Migrations are a separate image that runs before a release; a lock keeps two runs from overlapping.

Development sign-in is removed from the production bundle at build time. A test inspects the bundle to prove it.
