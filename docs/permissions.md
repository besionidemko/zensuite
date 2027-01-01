# Permissions

The role table of the specification is data in [`role-permissions.ts`](../packages/core/src/access/role-permissions.ts). That file is the only source: the API asks it for every request, and the web app receives the result as capabilities. `role-table.test.ts` has a test for each cell.

- Everyone is a Member. Admin, HR and Manager are added to that, and a person may hold several. Their permissions add up.
- Anything the table does not allow is denied.
- Nobody may approve their own leave or time, or change their own roles.
- Admins do not see employee records. HR does not manage accounts.
- "Direct reports" follows the manager set on each person.

## Projects

- A project has a Lead, Contributors and Viewers. Leads change its settings, Contributors change tasks, Viewers read and comment.
- Admins see and manage every project. To change tasks they need to be members, like everyone else.
- Leads and Admins create, change, start, close and delete sprints. Contributors move tasks in and out of them.
- People outside a project get "not found", never "not allowed", so they do not learn that it exists.
- Task keys, search results, live updates, notifications and file addresses all go through the same check.

## Time

- Everyone records their own time and sees it in reports. Nobody else can change it.
- A manager approves the weeks and corrections of their direct reports. For people without an active manager, the fallback approver of the time settings does.
- Someone else's week is "not found" for anyone who does not approve it, also for Admins and HR, who see its hours in reports.
- In reports, Admins and HR see everyone. Managers see their direct reports. Whoever leads a project sees all time spent on it, but not the working hours of the people.
- Admins and HR change working hours, holidays and the other time settings.

## Changing the table

1. Change the cell in `role-permissions.ts` and the expected value in `role-table.test.ts`.
2. Describe the reason in [DECISIONS.md](DECISIONS.md).

## First administrator

People listed in `BOOTSTRAP_ADMIN_EMAILS` become administrators when their account is created, at their first sign-in. The setting does nothing for accounts that already exist.
