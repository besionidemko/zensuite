# Progress

Every requirement in [ZENSUITE_PROMPT.md](ZENSUITE_PROMPT.md), grouped by the phase that delivers it. `[x]` means built and checked. Integration work without live credentials is marked "built, not verified live".

**Current phase:** 1 to 4 are complete. Phase 5 has not started.

## Rules for every phase

- Lint, typecheck, test, end-to-end test and build are green
- Every source file has a purpose header; no dead code, stubs, skipped tests or committed secrets
- New screens are reviewed in light and dark at 1440px and 390px
- New screens have loading, empty, error, no-access, offline and long-content states
- New endpoints have integration tests against real PostgreSQL, including forbidden cases
- New strings exist in English and Albanian
- The full diff is reviewed before the phase closes

## Phase 1: Foundation

- [x] Monorepo: pnpm workspaces, Turborepo, strict TypeScript
- [x] Lint: file header check, import boundaries, no circular imports, no `any`, unused exports
- [x] CI: lint, types, tests, build, image scan, dependency scan, secret scan (ran and passed on GitHub for phase 1)
- [x] Docker: `docker compose up` for local use, small non-root production images, migrations as a separate job
- [x] PostgreSQL schema and SQL migrations with Drizzle; `pnpm db:seed`
- [x] Design tokens: color, type, spacing, radius, elevation, motion; light and dark; comfortable and compact
- [x] Base components and a gallery page showing every state
- [x] App shell: collapsible role-aware sidebar, header, mobile navigation, offline notice
- [x] Sign-in with Google and Microsoft Entra ID (built, not verified live)
- [x] Sign-in restricted to configured company domains
- [x] Server-side sessions in secure HTTP-only cookies; instant revocation
- [x] Development-only sign-in that cannot exist in a production build
- [x] Global roles; admin manages roles; permission policy for the whole role table
- [x] A test for each cell of the role table at policy level
- [x] Append-only audit log with redaction: sign-ins, role changes
- [x] Generated OpenAPI; Zod schemas shared with the web app
- [x] Validation, CSRF protection, strict CSP, rate limits
- [x] JSON logs, Prometheus metrics, `/health/live`, `/health/ready`
- [x] Worker app running a scheduled job (expired session cleanup)
- [x] English and Albanian translation files; localized dates and numbers
- [x] Automated accessibility check on every main screen
- [x] README, architecture, permissions and sign-in setup docs
- [x] _Acceptance:_ a user can sign in; an admin can manage roles; permission tests pass; lint fails on a missing header or forbidden import

## Phase 2: Projects and tasks

- [x] Projects: name, unique key, description, color, status, client, lead, members, dates, milestones
- [ ] Linked repos of a project: arrive with Azure Repos in phase 6 and GitHub in phase 7
- [x] Project roles: Lead, Contributor, Viewer; API tests for the project rows of the role table
- [x] Configurable workflow; statuses belong to a fixed category; automations and reports use the category
- [x] Task keys never reused and still resolving after a move
- [x] Task types with parent and child hierarchy
- [x] Task fields: title, description, status, priority, assignee, reporter, labels, component, milestone, points, estimate, due date, sprint
- [x] Checklists, attachments, comments with mentions and reactions, watchers
- [x] Relations: blocks, blocked by, relates to, duplicates
- [x] Full activity history
- [x] Views: board (drag and drop, swimlanes, WIP limits), list (inline editing, grouping, bulk edit), backlog, timeline, calendar
- [x] Filters on every field; personal and shared saved views; state in the URL
- [x] My Work across projects
- [x] Search across tasks, comments, projects and people: permission-aware, typo-tolerant, exact key first
- [x] Realtime over WebSocket through Redis, patching the cache
- [x] Command palette and shortcuts (`C`, `/`, `?`, arrows, `Enter`), disabled while typing
- [x] Task side panel with its own URL and a full-page option
- [x] Home: my tasks and running sprints (phase 4 added hours and approvals, phase 5 adds who is off)
- [x] Creating a task needs only a title; undo instead of confirmation; drafts kept
- [x] Inline editing with optimistic updates and rollback; drag alternatives; screen-reader announcements
- [x] Optimistic concurrency on edits; 30-day trash for tasks and projects
- [x] Files: S3-compatible storage, presigned uploads, type and size limits, short-lived URLs, separate origin (checked against SeaweedFS, not against a cloud provider)
- [x] Rich text sanitized on the server
- [ ] SSRF guard for user-supplied URLs: arrives in phase 6, the first to request such addresses
- [x] In-app notifications
- [x] Cursor pagination, no N+1 queries, virtualized lists, prefetch on hover
- [x] _Acceptance:_ two browsers see changes within a second; 500-task board drags at 60 fps and loads within its budget

## Phase 3: Sprints

- [x] Plan by dragging from the backlog, with capacity per person
- [x] Goal, start, end, points and hours committed
- [x] Active sprint board; scope added after the start is flagged
- [x] Closing asks where unfinished tasks go
- [x] Burndown, burnup, velocity; completed report that never changes
- [x] Daily snapshots
- [x] Sprint field on tasks, in filters, bulk edit and history; running sprints on Home
- [x] _Acceptance:_ a sprint is planned, run, closed and reported with correct charts

## Phase 4: Timesheets

- [x] One running timer per person, in the header, shared between devices; starting another stops the first and says so; `T` shortcut
- [x] Manual entry; accepts `1h 30m`, `1.5`, `1:30`, `90m`
- [x] Keyboard-editable weekly grid with totals and copy last week
- [x] Integer minutes, UTC instants, plain work dates; midnight and daylight-saving handling
- [x] No overlapping timers, future entries or days over 24 hours; prompt after 10 hours
- [x] Settings: working hours, holiday calendar, week start, overtime threshold, billable default, fallback approver
- [x] Draft, submitted, approved, rejected; missing-hours warnings; bulk approval with exceptions first
- [x] Locked weeks change only by correction request, keeping both values
- [x] Nobody approves their own; API tests for the timesheet rows of the role table
- [x] Reminders before the deadline and to approvers
- [x] Reports by person, project, client, task type and period; XLSX, CSV and PDF exports; large exports in the background
- [x] _Acceptance:_ a full week goes from timer to locked; export totals match the screen

## Phase 5: HR and leave

- [ ] Employee records, contracts, documents
- [ ] HR record privacy: 404 for private records, explicit audited Admin grant, reads audited
- [ ] Org chart from the manager field; cycles rejected
- [ ] Leave types, allowance, accrual, carry-over, half days, balance before requesting, teammate conflicts
- [ ] Approved leave updates calendar, capacity and timesheet; cancelling reverses all three
- [ ] Leave rules and public holidays are data edited by HR
- [ ] Team calendar
- [ ] Leaving employees: deactivate, end sessions and tokens, reassign work, keep history
- [ ] API tests for the HR and leave rows of the role table
- [ ] _Acceptance:_ approved leave changes calendar, capacity and timesheet; cancelling reverses it

## Phase 6: Azure DevOps

- [ ] Wizard: connect, choose project, map, preview, import, compare
- [ ] Import items, hierarchy, iterations, area paths, states, points, estimates, completed work, assignees, comments, attachments, tags, relations, linked PRs and commits
- [ ] Agile, Scrum, Basic and custom processes with default mappings
- [ ] People matched by email; unmatched names kept on history
- [ ] Original ID and URL saved; old IDs searchable
- [ ] Completed work kept as imported hours, separate from timesheets
- [ ] HTML and Markdown converted safely; inline images moved to our storage
- [ ] Paging within limits; never stops silently at a query limit
- [ ] Re-run updates by original ID; resumes after failure; reports edit conflicts
- [ ] No notifications or automations during import
- [ ] Comparison report with every skipped item and reason
- [ ] Strictly read-only toward Azure DevOps
- [ ] Integration foundation: encrypted tokens, webhook verification, idempotency, retry, dead-letter queue, admin page, replay
- [ ] Azure Repos linking and automations; merged only when status is `completed`
- [ ] Pipeline and deployment status on tasks; failure alerts
- [ ] _Acceptance:_ importing twice from the fake creates no duplicates and the report matches

## Phase 7: GitHub

- [ ] GitHub App; repos linked to projects; keys found in branches, commits, PR titles and bodies
- [ ] Branch, PR, review and check status on tasks; suggested branch name
- [ ] Default automations, editable per project
- [ ] _Acceptance:_ a merged PR moves its task; a repeated webhook does nothing

## Phase 8: Slack and Teams

- [ ] Shared notification layer; personal and channel notifications per project
- [ ] Create a task from a message, search, timer, log time
- [ ] Approve or reject from a message with permission re-checked at click time
- [ ] Unfurls limited to what the audience may see
- [ ] Teams on Microsoft's currently supported SDK
- [ ] _Acceptance:_ a manager approves from a message; an unauthorized click is refused

## Phase 9: Gmail and Outlook

- [ ] Personal mailbox connection; pick an email to create a task or link a thread
- [ ] Only explicitly linked content is stored
- [ ] Approved leave synced to personal calendars when enabled
- [ ] _Acceptance:_ a chosen email becomes a task and nothing else is stored

## Phase 10: MCP server

- [ ] Current MCP transport and OAuth; separate read and write scopes
- [ ] All twelve tools, acting as the signed-in user
- [ ] No HR data, approvals, deletion or admin actions
- [ ] Task text treated as untrusted; writes audited with the client's name and marked in task history
- [ ] Setup page for Claude, Claude Code and ChatGPT; sample `CLAUDE.md`
- [ ] _Acceptance:_ a test client lists tasks and logs time, and cannot reach HR data

## Phase 11: Hardening

- [ ] Seed at full scale; every budget measured in `docs/PERFORMANCE.md`
- [ ] Indexes justified with `EXPLAIN ANALYZE`
- [ ] OpenTelemetry tracing
- [ ] Security and accessibility review; full visual review
- [ ] Helm chart, Argo CD application, zero-downtime rolling updates
- [ ] Scheduled database and file backups; restore script run and tested
- [ ] Runbook, backup and restore, and a guide per integration
- [ ] Final report
- [ ] _Acceptance:_ every item is checked or listed below as an open issue

## Open issues

- Four speed limits are missed, see [docs/PERFORMANCE.md](docs/PERFORMANCE.md): going between views with cached data, timeline data with 1,000 tasks, changing 50 tasks at once, and searching for a single common letter.
- The Albanian texts need a check by a native speaker.
- Sign-in with Google and Microsoft has not been tried with real accounts.
