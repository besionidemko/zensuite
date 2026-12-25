# ZenSuite build plan

The requirements are in [ZENSUITE_PROMPT.md](../ZENSUITE_PROMPT.md). This file says how we get there. Status lives in [PROGRESS.md](../PROGRESS.md) and choices in [DECISIONS.md](DECISIONS.md).

## Architecture

```
web ─┐
     ├─ HTTP / WebSocket ─> api ─┐
MCP clients ─> mcp ──────────────┼─> core ─> db ─> PostgreSQL
Redis queues ─> worker ──────────┘     └──> contracts
                 api, worker ─> integrations (real client or local fake)
```

- `contracts` holds Zod schemas and types and depends on nothing else in the repo.
- `db` holds the Drizzle schema, migrations and seed.
- `core` holds every rule: permissions, validation across records, transactions, audit entries. It imports no web, queue or UI framework.
- `integrations` has one folder per provider with a real client and a fake behind one interface.
- Apps translate between a transport and `core`. They hold no business rules.
- Imports only point down this list. `pnpm lint` fails otherwise.

## Phases

| #   | Phase              | Main output                                                      | Depends on              |
| --- | ------------------ | ---------------------------------------------------------------- | ----------------------- |
| 1   | Foundation         | Monorepo, CI, database, design system, sign-in, roles, audit log | none                    |
| 2   | Projects and tasks | Projects, workflow, task views, realtime, search, palette, files | 1                       |
| 3   | Sprints            | Planning, capacity, snapshots, charts, closing                   | 2                       |
| 4   | Azure DevOps       | Import wizard, Repos, Pipelines                                  | 2, 3                    |
| 5   | Timesheets         | Timer, weekly grid, approvals, reports, exports                  | 2                       |
| 6   | HR and leave       | Employee records, leave, calendar, offboarding                   | 5                       |
| 7   | GitHub             | App, webhooks, automations                                       | 4 (shared linking code) |
| 8   | Slack, Teams       | Shared notification layer, approvals from messages               | 5, 6                    |
| 9   | Gmail, Outlook     | Linked emails, leave calendar sync                               | 2, 6                    |
| 10  | MCP server         | Tools, OAuth, scopes                                             | 2, 3, 5                 |
| 11  | Hardening          | Budgets, security review, Helm, Argo CD, backups, docs           | all                     |

Phase 3 computes capacity from working hours. Approved leave and holidays join that calculation in phase 6, when those records exist.

## Data model

Built in phase 1:

- `users`: profile, status, manager, preferences, version
- `user_roles`: elevated global roles; everyone is implicitly a Member
- `user_identities`: provider and subject pairs, the only key used to recognise a returning person
- `sessions`: hash of the session token, device, last use, expiry
- `audit_events`: append-only, protected by a database trigger

Planned:

- **Projects:** `projects`, `project_members`, `clients`, `milestones`, `components`, `labels`, `workflow_statuses`, `project_key_aliases`
- **Tasks:** `tasks` (project, number, type, parent, status, sprint, version), `task_keys` (every key a task ever had), `task_relations`, `task_watchers`, `checklist_items`, `comments`, `comment_reactions`, `attachments`, `task_activity`, `saved_views`
- **Sprints:** `sprints`, `sprint_commitments`, `sprint_daily_snapshots`, `sprint_reports`
- **Timesheets:** `running_timers` (one per person, enforced by primary key), `time_entries` (integer minutes and a plain work date), `timesheets` (person and week), `timesheet_corrections`, `work_schedules`, `holiday_calendars`, `holidays`
- **HR:** `employee_records`, `employment_contracts`, `employee_documents`, `hr_access_grants`, `leave_types`, `leave_policies`, `leave_ledger` (balance is the sum of its entries), `leave_requests`
- **Integrations:** `integration_connections` (encrypted tokens), `webhook_deliveries` (unique delivery ID), `external_links`, `import_runs`, `import_items`
- **Notifications:** `notifications`, `notification_preferences`

Conventions: UUIDv7 primary keys, `timestamptz` for instants, `date` for work dates, integer minutes for durations, `version` on every row people edit together, `deleted_at` for the 30-day trash.

## Risks

| Risk                                                | Response                                                                                           |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Permissions drift between web, Slack, Teams and MCP | One policy table in `core`; every client calls the same functions; a test per cell                 |
| Import silently loses data                          | Page by ID ranges, count both sides, list each skipped item, re-runnable by original ID            |
| Time zones and daylight saving corrupt totals       | Plain dates for work days, instants in UTC, split-by-day logic isolated and unit tested            |
| Two people overwrite each other                     | `version` check on every edit, conflict returned to the client                                     |
| Integrations unverified without credentials         | Fakes built from documented payloads; items marked "built, not verified live"                      |
| A fake or development sign-in reaches production    | Left out of the production bundle, refused by configuration, checked by a test on the build output |
| 500-task board misses 60 fps                        | Virtualized columns, memoized cards, measured in phase 2 before more views are built               |
| JavaScript exceeds 200 KB                           | Route-level splitting, editor and charts lazy-loaded, size printed by every build                  |
| HR data leaks through search, logs or audit entries | Separate tables, redaction in the audit writer, forbidden-case tests per endpoint                  |
