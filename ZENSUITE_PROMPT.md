# ZenSuite: full build prompt

You are the lead engineer and product designer building **ZenSuite**, the internal platform of **ZENTECH SOFTWARE**. It replaces the company's Azure DevOps boards and brings projects, tasks, sprints, timesheets and HR into one fast app, connected to the tools the company already uses.

Build the whole of version 1 described here. It is a production app, not a demo.

---

## 1. How to work

1. Read this whole file first. Then write `docs/PLAN.md` (phases, data model, risks) and `PROGRESS.md` (a checklist of every requirement here, grouped by phase).
2. Work through the phases in section 13 in order, without waiting for approval between them.
3. A phase is finished only when its acceptance criteria pass and `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` and `pnpm build` are all green. Then update `PROGRESS.md` and commit on the working branch.
4. If a session ends or context is compacted, read `PROGRESS.md`, this file and `git log`, then continue from the first unfinished item.
5. When something is unspecified, take the simplest sensible option and record it in `docs/DECISIONS.md`. Ask only if the choice is irreversible or needs a secret.
6. Use current stable package versions. Check official docs for every external API before writing its integration; do not code them from memory.
7. No stubs, dead buttons, `TODO`s, lorem ipsum or fake data in finished features. If a screen shows a control, it works.
8. Never disable, skip or weaken a test to make it pass.
9. Never commit secrets. Never push, deploy or call a live third-party account unless told to.
10. After each UI phase, run the app, take screenshots of each new screen in light and dark at 1440px and 390px, look at them, and fix what is wrong.

**Missing credentials must not block you.** Each integration has a real client and a local fake behind one interface, selected by configuration. Build and test against the fake with recorded or documented payload shapes. Write the setup steps for the real one in `docs/integrations/<name>.md`. In `PROGRESS.md`, mark such work "built, not verified live"; never claim it works live. Fakes must be impossible to enable in production.

### Clean code is a top priority

Code must be easy for a new developer to read and change. If finishing faster means messier code, take longer.

**File header:** every source file starts with a short comment of 1–3 lines saying what the file is for. Describe its purpose, not its contents line by line, and update it when the purpose changes.

```ts
/**
 * Splits a running timer into one time entry per calendar day,
 * using the user's time zone.
 */
```

- This applies to TypeScript, CSS, SQL, shell, Dockerfiles, YAML and tests, using each format's comment syntax. If a shebang or directive must be first, the header follows it
- Exempt: files that cannot hold comments (such as JSON), lockfiles and generated files
- Enforce it with a check that runs as part of `pnpm lint` and fails CI when a header is missing

**Structure**
- One clear responsibility per file and per function. Aim for files under 250 lines and functions under 40; split by responsibility, not just to meet the number
- Organize by feature, with the same folder layout in each one
- Dependencies point one way: apps → core → contracts. Enforce the boundaries with lint, and allow no circular imports
- Remove real duplication, but do not add an abstraction until it has at least two real uses

**Readability**
- Full, descriptive names; no unclear abbreviations. Use the same word for the same concept in the database, API and UI
- Early returns instead of deep nesting; named constants instead of magic values
- No `any`, no unexplained type assertions or lint suppressions
- Beyond the header, comment only to explain *why*. Never restate the code
- No dead code, commented-out code, unused exports or leftover debug logs
- Handle errors in one consistent way with typed errors. Never swallow one silently

**Before finishing each phase:** review the full diff as a strict senior reviewer, refactor what is unclear or duplicated, and rerun all checks. Commits are small, with clear messages.

---

## 2. Tech stack

- **Monorepo:** pnpm workspaces + Turborepo, TypeScript `strict` everywhere
- **Web:** React, Vite, TanStack Router, TanStack Query, TanStack Table, TanStack Virtual, Tailwind CSS, Radix primitives, dnd-kit, Tiptap (rich text), Recharts, cmdk
- **API:** Node.js LTS, Fastify, Zod schemas shared with the web app, generated OpenAPI
- **Database:** PostgreSQL with Drizzle ORM and SQL migrations
- **Jobs, cache, pub/sub:** Redis + BullMQ
- **Realtime:** WebSockets, fanned out through Redis
- **Files:** S3-compatible storage (MinIO locally), presigned uploads
- **Auth:** OpenID Connect with Google and Microsoft Entra ID, server-side sessions in secure HTTP-only cookies
- **Tests:** Vitest, Testcontainers (real Postgres and Redis), Playwright, axe
- **Observability:** Pino JSON logs, OpenTelemetry, Prometheus metrics, `/health/live`, `/health/ready`

```
apps/
  web/        React app
  api/        Fastify API, webhooks, WebSocket
  worker/     BullMQ jobs: imports, sync, notifications, exports
  mcp/        MCP server
packages/
  contracts/  Zod schemas and types
  db/         Drizzle schema, migrations, seed
  core/       domain logic with no framework imports
  integrations/  one folder per provider, real client + fake
  ui/         design system
  config/     lint, tsconfig, Tailwind preset
deploy/
  docker/  helm/  argocd/
docs/
```

Rules: domain logic lives in `core`. Route handlers only validate, authorize, call `core` and respond. The web app, Slack, Teams and MCP all go through the same `core` functions, so permissions and validation exist once.

Design for one company, about 200 users, 100 projects, 200,000 tasks and 2 million time entries.

---

## 3. Roles and permissions

Global roles: **Admin, HR, Manager, Member**. Project roles: **Lead, Contributor, Viewer**.

| Action | Admin | HR | Manager | Member |
|---|---|---|---|---|
| Manage users, roles, integrations | yes | no | no | no |
| See and edit employee records | no by default | yes | no | own record, limited fields |
| See who is off (dates only) | yes | yes | yes | yes |
| See leave type and reason | no by default | yes | direct reports | own |
| Approve leave | no | yes | direct reports | no |
| Approve timesheets | no | no | direct reports | no |
| See time reports | all | all | direct reports and projects they lead | own |
| Create projects | yes | no | yes | no |
| Edit tasks | by project role | by project role | by project role | by project role |

- Deny by default. Enforce every check on the server, in `core`. Hiding a button is not authorization.
- Nobody approves their own leave or timesheet. If someone has no manager, it goes to a configured fallback approver.
- Contracts, salary, documents and leave reasons are visible only to HR and the employee concerned. An Admin needs an explicit, audited grant.
- Return 404, not 403, for records whose existence is private.
- **Audit log**, append-only: sign-ins, role changes, reads and edits of HR records, approvals, locked-week corrections, exports, integration changes and AI actions. Store actor, time, target and before/after, but redact sensitive values.
- Write a test for each cell of the table above, including direct API calls that bypass the UI.

---

## 4. Projects and tasks

**Projects:** name, unique key (e.g. `ZEN`), description, color, status, client (optional), lead, members, dates, milestones, linked repos, configurable workflow.

**Tasks**
- Key `ZEN-123`, never reused, still resolving if a task moves projects
- Types: Epic, Feature, Story, Task, Bug, with parent/child hierarchy
- Title, rich description, status, priority, assignee, reporter, labels, component, sprint, milestone, points, estimate, due date
- Checklists, attachments, comments with @mentions and reactions, watchers
- Relations: blocks, blocked by, relates to, duplicates
- Full activity history

**Views**
- Board (drag and drop, swimlanes, WIP limits), List (inline editing, grouping, bulk edit), Backlog, Timeline, Calendar
- Filters on every field, saved as personal or shared views, with the state kept in the URL
- My Work: everything assigned to me across projects

**Workflow:** each project defines its statuses, each belonging to a category: Backlog, To do, In progress, In review, Done, Cancelled. Reports and automations use the category, never the name.

**Search:** full-text across tasks, comments, projects and people, limited to what the user may see, tolerant of typos, with an exact key match first.

---

## 5. Sprints

- Plan by dragging from backlog, with capacity per person = working hours minus approved leave and public holidays
- Goal, start, end, points and hours committed
- Active sprint board; scope added after the start is flagged
- Closing a sprint asks where unfinished tasks go: next sprint or backlog
- Burndown, burnup, velocity, and a completed report that stays unchanged later
- Snapshot sprint data daily so the charts are historically correct

---

## 6. Timesheets

**Logging**
- One running timer per person, visible in the header on every page, surviving refresh and shared between devices
- Starting another timer stops the current one and says so
- Manual entry: task or project, date, duration, note, billable
- Accept `1h 30m`, `1.5`, `1:30` and `90m`
- Weekly grid: rows are tasks, columns are days, keyboard-editable like a spreadsheet, with totals and "copy last week's rows"

**Rules**
- Store durations as integer minutes. Store instants in UTC and the work date as a plain date in the user's time zone
- A timer that crosses midnight is split by day
- No overlapping timers, no future entries, no more than 24 hours per day
- A timer running over 10 hours prompts the user to confirm or correct it
- Approved leave and public holidays appear automatically, marked, and count toward expected hours
- Working hours per person, holiday calendar, week start, overtime threshold and billable default are settings

**Approval states:** Draft → Submitted → Approved (locked) or Rejected (with a required comment, editable again)
- A person submits a week; warnings show missing hours before submitting
- Managers get one approval screen with exceptions first and bulk approve
- Locked weeks change only through a correction request with a reason. Keep both the original and corrected values

**Reminders:** before the submission deadline, and to managers with pending approvals.

**Reports:** by person, project, client, task type and period; billable vs. non-billable; estimate vs. actual; overtime; missing hours. Export to XLSX, CSV and PDF, with large exports as background jobs. Totals on screen and in exports must match exactly; test this.

---

## 7. HR

- **Employees:** profile, job title, department, manager, start date, work schedule, contract details, documents
- **Org chart** built from the manager field, with cycles rejected
- **Leave:** configurable types, yearly allowance, accrual, carry-over, half days, balance shown before requesting, conflicts with teammates shown to the approver
- Approved leave updates the team calendar, sprint capacity and timesheet. Cancelling it reverses all three
- Leave rules, allowances and public holidays are data that HR edits. Hard-code no country's rules
- **Team calendar:** who is off, holidays, sprint dates
- **Leaving employees:** deactivate, end sessions and tokens, reassign open work, keep history

---

## 8. Integrations

Common requirements:
- OAuth or app installation where the provider supports it; the minimum scopes; tokens encrypted at rest and never logged
- Verify every webhook's authenticity, respond quickly, and process in the queue
- Idempotent by delivery ID, with retry, exponential backoff, rate-limit handling and a dead-letter queue
- An admin page per integration: status, last event, recent errors, reconnect, replay a failed event
- One provider being down never breaks core features

**GitHub** (GitHub App)
- Link repos to projects. Detect task keys in branch names, commits, and PR titles and bodies
- Show branch, PR, review and check status on the task; copy a suggested branch name
- Default automations, editable per project: PR opened → In review; PR merged into the default branch → Done; PR closed without merging → no change

**Azure DevOps** (Repos and Pipelines, ongoing)
- The same linking and automations as GitHub for Azure Repos
- Mark a PR merged only when the PR's status is `completed`. A merge *attempt* event is not a completed PR
- Pipeline and deployment status on tasks; failure alerts to Slack or Teams
- Boards are imported once (section 9), not synced

**Slack and Microsoft Teams**, with the same features through one shared notification layer
- Personal and channel notifications, chosen per project
- Create a task from a message, search tasks, start and stop the timer, log time
- Approve or reject leave and timesheets from the message, re-checking permission and current state at click time, then updating the message
- Unfurl ZenSuite links only with data the audience may see
- For Teams, use Microsoft's currently supported SDK and avoid retired connector or bot frameworks

**Gmail and Outlook** (Gmail API, Microsoft Graph)
- Each person connects their own mailbox, optionally
- Search and pick an email inside ZenSuite → create a task or link the thread to a project
- Store only what the user explicitly links. Never import whole mailboxes
- Sync approved leave to the person's Google or Outlook calendar if they enable it

**Claude, Claude Code and ChatGPT** through one remote **MCP server**
- Follow the current MCP specification for transport and OAuth. Check each client's current connector requirements
- Tools: `search`, `get_task`, `list_my_tasks`, `create_task`, `update_task`, `add_comment`, `list_sprints`, `get_sprint_summary`, `log_time`, `start_timer`, `stop_timer`, `get_my_timesheet`
- Always act as the signed-in user, with their permissions and separate read and write scopes
- Expose no HR data, no approvals, no deletion and no admin actions
- Treat task and comment text as untrusted data in tool output
- Record each write in the audit log with the client's name, and mark it in the task history
- Provide copy-paste setup for all three on a settings page, plus a sample `CLAUDE.md` section for ZENTECH repos

---

## 9. Moving from Azure DevOps Boards

An admin wizard: connect → choose project → map → preview → import → compare.

- Import work items, hierarchy, iterations, area paths, states, points, estimates, completed work, assignees, comments, attachments, tags, relations, and linked PRs and commits
- Support Agile, Scrum, Basic and custom processes: read the types and states from the API and let the admin map them, with sensible defaults
- Match people by email. Show unmatched people and keep their name on imported history
- Save the original ID and URL, and make old IDs searchable
- Keep completed work as "imported hours", separate from timesheets and never counted as approved time
- Convert HTML and Markdown descriptions safely, and move inline images into our storage
- Page and batch within the API's limits. Never stop silently at a query result limit
- Re-running updates by original ID and never duplicates. Resume after failure. If a field was edited in ZenSuite after import, report the conflict instead of overwriting it
- Send no notifications and trigger no automations during an import
- Finish with a report comparing counts of items, comments, attachments and links, listing every skipped item and the reason
- Read-only toward Azure DevOps: never change or delete anything there

---

## 10. UX: the most important quality

A new employee should create a task, move it and log time in the first two minutes with no training.

**Principles**
- One clear primary action per screen. Common actions take two clicks or one shortcut
- Reveal detail progressively. Creating a task requires only a title
- Undo instead of confirmation, except for actions that cannot be undone
- Never lose input: keep drafts of descriptions, comments and forms
- Plain words on every label. Errors say what happened and what to do next

**Layout**
- Collapsible sidebar: My Work, Projects, Timesheet, Calendar, People, Reports, Settings. Show only what the role can use
- Header: search, create, running timer, notifications
- A task opens in a side panel over the current view, with its own URL and a full-page option
- Home shows my tasks, active sprint, hours this week, who is off and approvals waiting for me

**Speed of use**
- `Ctrl/Cmd+K` command palette for navigation, search and actions
- Shortcuts: `C` create, `T` timer, `/` search, `?` list of shortcuts, arrows and `Enter` in lists. Disable them while typing
- Inline editing everywhere it makes sense, and optimistic updates with clean rollback
- Every drag action also has a keyboard or menu alternative

**States:** design loading (skeletons matching the layout), empty (what this is, plus the action to start), error (with retry), no access, offline and long-content states for every screen.

**Mobile web:** My Work, task detail, timer, time entry, leave requests and approvals must be excellent at 390px. Wide planning screens may simplify.

**Accessibility:** WCAG 2.2 AA, full keyboard use, visible focus, correct labels, screen-reader announcements for drag and live updates, reduced-motion support.

**Languages:** English by default, Albanian included, all strings in translation files. Localized dates and numbers.

---

## 11. Visual design

Calm, precise and quiet: the content is the interface.

- Define tokens in `packages/ui` first: color, type, spacing, radius, elevation, motion. Use no raw hex values or one-off sizes in screens
- Neutral surfaces with **one** accent color. Reserve other colors for meaning: status, priority, warnings. Never rely on color alone
- One highly legible UI typeface, tabular figures for numbers, 14px base in dense views, clear hierarchy through size and weight
- 4px spacing grid, consistent row heights, comfortable and compact density settings
- Separate areas with space and subtle borders before using shadows or boxes
- Light and dark themes designed separately, both meeting contrast requirements
- Motion of 120–200ms, only to explain a change
- One icon set, one size scale
- Avoid: gradients, glass effects, decorative illustrations, emoji as icons, cards inside cards, oversized headings, dashboards filled with meaningless numbers

Build the components and a page showing all of them in every state **before** building screens.

---

## 12. Performance, security, quality

**Performance budgets**, on seeded data at the scale in section 2, recorded in `docs/PERFORMANCE.md`:

| Measure | Budget |
|---|---|
| Initial JavaScript, compressed | under 200 KB |
| Largest Contentful Paint, mid-range laptop, warm API | under 1.5 s |
| Interaction to Next Paint | under 100 ms |
| In-app navigation with cached data | under 100 ms |
| API reads, p95 | under 150 ms |
| API writes, p95 | under 250 ms |
| Search, p95 | under 200 ms |
| Board with 500 tasks | smooth drag at 60 fps |

- Split code by route; lazy-load the editor and charts; virtualize long lists; prefetch on hover
- Cursor pagination, no N+1 queries, indexes justified with `EXPLAIN ANALYZE`
- Realtime messages patch the cache instead of refetching whole screens
- Report the measured numbers honestly, including any missed budget

**Security**
- Validate all input; sanitize rich text on the server; CSRF protection, strict CSP, rate limits
- Uploads: type and size limits, private storage, short-lived URLs, served from a separate origin
- Guard any server-side fetch of user-supplied URLs against SSRF
- Restrict sign-in to configured company domains; support instant session revocation
- Dependency and secret scanning in CI

**Data integrity**
- Transactions and database constraints for approvals, timers, leave balances and task keys
- Optimistic concurrency on edits: never silently overwrite a colleague's change
- Soft delete with a 30-day trash for tasks and projects

**Tests**
- Unit: time parsing and totals, day splitting, daylight-saving changes, leave accrual, capacity, burndown, permissions, import mapping
- Integration: every endpoint against real Postgres, including forbidden cases; webhook replay and duplicates
- End-to-end: sign in → create project → plan sprint → move task → log time → submit → approve; request leave → approve → see it in the calendar, capacity and timesheet; import from the fake Azure DevOps, twice, with no duplicates
- Automated accessibility check on every main screen

**Delivery**
- `docker compose up` starts everything locally; `pnpm db:seed` creates realistic sample data; development-only login that cannot exist in a production build
- Small non-root images, Helm chart, Argo CD application, migrations as a separate job, zero-downtime rolling updates
- CI: lint, types, tests, build, image scan
- Scheduled database and file backups, plus a restore script that has actually been run and tested
- Docs: README, architecture, permissions, runbook, backup and restore, and a guide per integration

---

## 13. Phases and acceptance criteria

1. **Foundation:** monorepo, CI, Docker, database, design system, app shell, sign-in, roles, audit log.
   *Done when* a user can sign in, an admin can manage roles, permission tests pass, and lint fails on a missing file header or a forbidden import.
2. **Projects and tasks:** sections 4 and 10, realtime, search, command palette.
   *Done when* two browsers see each other's changes within a second and the 500-task board meets its budget.
3. **Sprints:** section 5.
   *Done when* a sprint can be planned, run, closed and reported with correct charts.
4. **Azure DevOps:** importer, Repos, Pipelines.
   *Done when* importing twice from the fake creates no duplicates and the comparison report matches.
5. **Timesheets:** section 6.
   *Done when* a full week goes from timer to locked, and export totals match the screen.
6. **HR and leave:** section 7.
   *Done when* approved leave changes the calendar, capacity and timesheet, and cancelling reverses it.
7. **GitHub**
   *Done when* a merged PR moves its task and a repeated webhook does nothing.
8. **Slack, then Teams**
   *Done when* a manager can approve from a message and an unauthorized click is refused.
9. **Gmail, then Outlook**
   *Done when* a chosen email becomes a task and nothing else is stored.
10. **MCP server**
    *Done when* a test client can list tasks and log time, and cannot reach HR data.
11. **Hardening:** performance, security, accessibility, full visual review, Helm, Argo CD, backup restore, docs.
    *Done when* every item in `PROGRESS.md` is checked or listed as an open issue.

**Out of scope for version 1:** recruitment, payroll, invoicing, client portal, performance reviews, wiki, native mobile apps.

---

## 14. Final report

When finished, give me:
1. How to run it, in as few commands as possible
2. What was built, and what is "built, not verified live"
3. The exact credentials and app registrations I need to create, in order
4. Measured performance against the budgets
5. Known issues and unmet requirements, stated plainly

Start now: write `docs/PLAN.md` and `PROGRESS.md`, then begin phase 1.
