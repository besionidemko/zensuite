/** Follows a week from the timer until it is locked, and fills others by keyboard. */
import { expect, test, type Page } from '@playwright/test';
import { addDays } from '@zensuite/contracts';
import { people, signedInAs, signIn } from './people.ts';
import { createTestProject, messages } from './test-project.ts';
import { cell, grid, inShort, letTimerRun, row, today, weekOf } from './week.ts';

const WORKDAYS = 5;

/** `work` is a task's key and title. */
async function chooseWork(page: Page, opener: string, work: string) {
  await page.getByRole('button', { name: opener }).click();
  await page.getByRole('combobox', { name: opener }).fill(work.split(' ')[0] ?? work);
  await page.getByRole('option', { name: work }).click();
}

async function submitWeek(page: Page) {
  await page.getByRole('button', { name: 'Submit week' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Submit week' }).click();
  await expect(page.getByText(`Waits for ${people.planner}`)).toBeVisible();
}

test('a week goes from the timer to being locked and corrected', async ({ browser, page }) => {
  const approver = await browser.newContext({ storageState: signedInAs.planner });
  const approvals = await approver.newPage();
  const title = 'Plan the launch';
  const project = await createTestProject(approvals, [title], {
    roles: { recordsTime: 'contributor' },
  });
  const work = `${project.taskKeys[0] ?? ''} ${title}`;
  await signIn(page, people.recordsTime, '/timesheet');

  await page.getByRole('button', { name: 'Timer, not running' }).click();
  await chooseWork(page, 'What are you working on?', work);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('button', { name: `on ${work}` })).toBeVisible();
  await letTimerRun(people.recordsTime, 1);
  await page.getByRole('button', { name: `on ${work}` }).click();
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await expect(messages(page)).toContainText(`recorded: ${work}`);
  await expect(row(page, title)).toBeVisible();

  await cell(page, work, today()).fill('7,5');
  await page.keyboard.press('Enter');
  await expect(row(page, title)).toContainText('7h 30m');
  await submitWeek(page);
  await expect(grid(page).getByRole('textbox')).toHaveCount(0);

  await approvals.goto('/approvals');
  const week = inShort(weekOf(today()));
  await approvals
    .getByRole('checkbox', { name: `Select ${people.recordsTime}, ${week}`, exact: true })
    .check();
  await approvals.getByRole('button', { name: 'Approve 1 week' }).click();
  await expect(messages(approvals)).toContainText('1 week approved');

  // The page of the person follows without loading again.
  await page.getByRole('button', { name: 'Request correction' }).click();
  await cell(page, work, today()).fill('6h');
  await page.getByRole('button', { name: 'Send correction' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('I left earlier');
  await dialog.getByRole('button', { name: 'Send correction' }).click();
  await expect(page.getByText('I left earlier')).toBeVisible();
  await expect(row(page, title)).toContainText('7h 30m');

  await expect(approvals.getByText('7h 30m to 6h')).toBeVisible();
  await approvals.getByRole('button', { name: `Approve: ${people.recordsTime}` }).click();
  await expect(row(page, title)).toContainText('6h');
  await expect(grid(page).getByRole('textbox')).toHaveCount(0);
  await approver.close();
});

test('weeks are filled by keyboard, and reports and files agree with them', async ({
  browser,
  page,
}) => {
  const lead = await browser.newContext({ storageState: signedInAs.planner });
  const project = await createTestProject(await lead.newPage(), ['Build', 'Review'], {
    roles: { fillsWeeks: 'contributor' },
  });
  const [build, review] = project.tasks.map(({ key, title }) => `${key} ${title}`);
  if (!build || !review) throw new Error('Both tasks are needed');
  // Older than all sample time.
  const weekStart = weekOf(addDays(today(), -42));
  await signIn(page, people.fillsWeeks, `/timesheet?day=${weekStart}`);
  await chooseWork(page, 'Add row', build);
  await chooseWork(page, 'Add row', review);

  for (let index = 0; index < WORKDAYS; index += 1) {
    await cell(page, build, addDays(weekStart, index)).focus();
    for (const time of ['7h 30m', '0:30']) {
      await page.keyboard.type(time);
      await page.keyboard.press('Enter');
    }
  }
  await expect(row(page, 'Build')).toContainText('37h 30m');
  await expect(row(page, /^Total/)).toContainText('40h');
  await page.reload();
  await expect(row(page, /^Total/)).toContainText('40h');

  await page.getByRole('link', { name: 'Next week' }).click();
  await page.getByRole('button', { name: 'Copy last week’s rows' }).click();
  await expect(cell(page, review, addDays(weekStart, 7))).toHaveValue('');

  const period = `from=${weekStart}&to=${addDays(weekStart, 6)}`;
  await page.goto(`/reports?kind=entries&${period}&project=${project.key}`);
  const report = page.getByRole('table', { name: 'Entries' });
  await expect(report.getByRole('row', { name: 'Total' })).toContainText('40h');
  for (const [format, extension] of [
    ['CSV', 'csv'],
    ['Excel (XLSX)', 'xlsx'],
    ['PDF', 'pdf'],
  ] as const) {
    await page.getByRole('button', { name: 'Export' }).click();
    const downloading = page.waitForEvent('download');
    await page.getByRole('menuitem', { name: format }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(new RegExp(`\\.${extension}$`));
    if (extension === 'csv') {
      const chunks = await (await download.createReadStream()).toArray();
      const lines = Buffer.concat(chunks as Buffer[])
        .toString()
        .trim()
        .split('\r\n');
      expect(lines.at(-1)).toContain('40:00');
    }
  }
  await expect(page.getByRole('list', { name: 'My exports' }).getByText('Ready')).toHaveCount(3);
  await lead.close();
});

for (const { screen, width, hasTouch } of [
  { screen: 'a narrow window', width: 800, hasTouch: false },
  { screen: 'a tablet', width: 800, hasTouch: true },
  { screen: 'a phone', width: 375, hasTouch: true },
]) {
  test(`the longest time fits in a cell on ${screen}`, async ({ browser }) => {
    const context = await browser.newContext({
      storageState: signedInAs.planner,
      viewport: { width, height: 800 },
      hasTouch,
      isMobile: hasTouch,
    });
    const page = await context.newPage();
    await page.goto('/timesheet');
    const field = grid(page).getByRole('textbox').filter({ visible: true }).first();
    await field.fill('23h 59m');
    const hiddenWidth = await field.evaluate((input) => input.scrollWidth - input.clientWidth);
    expect(hiddenWidth).toBe(0);
    // Nothing is saved.
    await field.press('Escape');
    await context.close();
  });
}
