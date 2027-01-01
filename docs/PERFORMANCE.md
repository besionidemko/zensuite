# Performance

Measured on 25 December 2026, at the end of phase 2. Recorded time and the first download were measured on 1 January 2027, at the end of phase 4.

## Setup

- **Data:** 100 projects with 2,000 tasks each (500 open), 200,000 tasks, 400,000 comments, 229,000 task labels, 200,000 checklist items, 50,000 files and 200 people. Texts draw on 12,000 words, some common and most rare.
- **Servers:** the API and PostgreSQL in Linux containers on a Windows laptop with 12 threads that was also running other programs. PostgreSQL has the settings in `docker-compose.yml`.
- **API times** are taken inside the API container, over 40 requests (15 for each search, 8 for changes to 50 tasks) after 3 to warm up.
- **Browser times** come from the production build in headless Chromium at 1440 × 900, which draws without a graphics card.

## Results

| Measure                                          | Budget | Measured           | Met    |
| ------------------------------------------------ | ------ | ------------------ | ------ |
| Initial JavaScript, compressed                   | 200 KB | 195.3 KB           | Yes    |
| Largest Contentful Paint                         | 1.5 s  | 0.4–0.9 s          | Yes    |
| Dragging on a board with 500 tasks               | 60 fps | 60 fps             | Yes    |
| Interaction to Next Paint: menus, search, typing | 100 ms | 24–96 ms           | Yes    |
| Interaction to Next Paint: opening a task        | 100 ms | 48–72 ms, once 120 | Partly |
| Going to a view whose data is cached             | 100 ms | 120–200 ms         | **No** |
| API reads, p95                                   | 150 ms | 24–147 ms          | Yes    |
| Timeline and calendar data with 1,000 tasks, p95 | 150 ms | 225 ms             | **No** |
| API writes, p95                                  | 250 ms | 42–56 ms           | Yes    |
| Changing 50 tasks at once, p95                   | 250 ms | 621 ms             | **No** |
| Search, p95                                      | 200 ms | 40–143 ms          | Yes    |
| Search for the single letter "i", p95            | 200 ms | 385 ms, median 102 | **No** |

p95 values move by up to a third between runs on this laptop. The board with 500 tasks took 147 ms in the last run and up to 180 ms in earlier ones, with medians of 104 to 121 ms.

## API reads

| Request                           | Median | p95    |
| --------------------------------- | ------ | ------ |
| Board, 500 tasks                  | 113 ms | 147 ms |
| Board, filtered                   | 67 ms  | 90 ms  |
| List, 100 tasks, any order        | 60 ms  | 89 ms  |
| Tasks of one person, all projects | 50 ms  | 77 ms  |
| All projects with task counts     | 81 ms  | 108 ms |
| One project                       | 17 ms  | 41 ms  |
| One task                          | 24 ms  | 28 ms  |

## Recorded time

With 1,990,000 time entries of about 200 people. These times are for the work behind each screen, without HTTP. The test data has few tasks, so each holds far more entries than a real one, which makes the estimates report slower than it would be.

| Work                                        | Median | p95    |
| ------------------------------------------- | ------ | ------ |
| One person's week                           | 22 ms  | 42 ms  |
| Weeks to approve, 190 people                | 37 ms  | 47 ms  |
| Report on recorded time, one month          | 38 ms  | 44 ms  |
| Report on recorded time, one year           | 248 ms | 264 ms |
| Report on hours against schedule, one month | 75 ms  | 92 ms  |
| Report on hours against schedule, one year  | 685 ms | 735 ms |
| Report on single entries, one month         | 34 ms  | 47 ms  |
| Report on single entries, one year          | 179 ms | 190 ms |
| Report on estimates, one month              | 731 ms | 780 ms |
| Report on estimates, one year               | 816 ms | 862 ms |

Reports on a month meet the budget of 150 ms for reads, except the one on estimates. Reports on a year do not.

## What made the difference

- **Report on single entries, 5.2 s to 0.2 s for a year.** The screen reads only the rows it shows, and the total comes from the database.
- **Report on hours, 2.1 s to 0.7 s for a year.** The days of each schedule are worked out once, not for every person.

- **Project list, 3.1 s to 0.1 s.** Tasks were counted twice for each project from the table itself. They are now counted once, from an index that holds all a count needs.
- **Board.** The indexes for comments, files and checklists also hold all their counts need, and PostgreSQL has enough memory for the tables in use.
- **Search, 0.9 s to under 0.2 s.** At most 4,000 tasks with a word are ranked, always including matches among the newest 2,000. Misspelled words are compared with the words in use, not with every title.
- **Changing 50 tasks, 1.5 s to 0.6 s.** Five are changed at a time.
- **Dates.** All dates on a page share one set of formatters. Each used to make its own.

## Left for phase 11

- Speed up reports on a year and the report on estimates.
- Send the timeline fewer values for each task.
- Measure again on hardware like production, and going between views with a graphics card.
