# ZenSuite

ZENTECH SOFTWARE's internal platform for projects, people and time. The full specification is in [ZENSUITE_PROMPT.md](ZENSUITE_PROMPT.md), and [PROGRESS.md](PROGRESS.md) shows what exists today.

## Run it

You need Docker.

```sh
docker compose up --build
```

Open <http://localhost:4300> and choose a sample person. Ilir Krasniqi is an administrator, Fatos Lika a member. `docker compose down` stops everything and keeps the data; add `--volumes` to delete it.

## Develop

You need Node.js 24, pnpm 12 and Docker.

```sh
pnpm install
cp .env.example .env
docker compose up -d postgres redis
pnpm db:migrate
pnpm db:seed
pnpm dev
```

| Address                                  | What it is                      |
| ---------------------------------------- | ------------------------------- |
| <http://localhost:4300>                  | Web app                         |
| <http://localhost:4300/components>       | Every component in every state  |
| <http://localhost:4310/api/openapi.json> | API description, once signed in |
| localhost:55432, localhost:56379         | PostgreSQL, Redis               |

## Check

| Command          | What it checks                                                        |
| ---------------- | --------------------------------------------------------------------- |
| `pnpm lint`      | Code rules, file headers, package boundaries, unused code, formatting |
| `pnpm typecheck` | Types                                                                 |
| `pnpm test`      | Unit and integration tests, against real PostgreSQL and Redis         |
| `pnpm test:e2e`  | Browser tests; saves screenshots of every screen in `e2e/screenshots` |
| `pnpm build`     | Production bundles and the size of the first download                 |

`pnpm format` formats everything. Before the first `pnpm test:e2e`, run `pnpm --filter @zensuite/e2e exec playwright install chromium`.

## Read more

- [Architecture](docs/architecture.md)
- [Permissions](docs/permissions.md)
- [Decisions](docs/DECISIONS.md) and [plan](docs/PLAN.md)
- Setup: [Google sign-in](docs/integrations/google-sign-in.md), [Microsoft sign-in](docs/integrations/microsoft-sign-in.md)
