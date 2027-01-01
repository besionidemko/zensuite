/** Words that appear inside exported files, in every language of the app. */
import type { Locale, ReportColumnName, ReportKind, TaskType } from '@zensuite/contracts';

export type ExportTexts = {
  titles: Record<ReportKind, string>;
  columns: Record<ReportColumnName, string>;
  taskTypes: Record<TaskType, string>;
  yes: string;
  no: string;
  none: string;
  total: string;
  page: (page: number, pages: number) => string;
};

const english: ExportTexts = {
  titles: {
    time: 'Recorded time',
    estimates: 'Estimates',
    hours: 'Working hours',
    entries: 'Time entries',
  },
  columns: {
    person: 'Person',
    project: 'Project',
    client: 'Client',
    task_type: 'Type',
    day: 'Date',
    week: 'Week from',
    month: 'Month',
    task: 'Task',
    title: 'Title',
    note: 'Note',
    recorded: 'Recorded',
    billable: 'Billable',
    non_billable: 'Not billable',
    is_billable: 'Billable',
    estimate: 'Estimate',
    difference: 'Difference',
    expected: 'Expected',
    holidays: 'Holidays',
    missing: 'Missing',
    overtime: 'Overtime',
  },
  taskTypes: { epic: 'Epic', feature: 'Feature', story: 'Story', task: 'Task', bug: 'Bug' },
  yes: 'Yes',
  no: 'No',
  none: 'None',
  total: 'Total',
  page: (page, pages) => `Page ${String(page)} of ${String(pages)}`,
};

const albanian: ExportTexts = {
  titles: {
    time: 'Koha e regjistruar',
    estimates: 'Vlerësimet',
    hours: 'Orët e punës',
    entries: 'Regjistrimet e kohës',
  },
  columns: {
    person: 'Personi',
    project: 'Projekti',
    client: 'Klienti',
    task_type: 'Lloji',
    day: 'Data',
    week: 'Java nga',
    month: 'Muaji',
    task: 'Detyra',
    title: 'Titulli',
    note: 'Shënimi',
    recorded: 'Regjistruar',
    billable: 'E faturueshme',
    non_billable: 'E pafaturueshme',
    is_billable: 'E faturueshme',
    estimate: 'Vlerësimi',
    difference: 'Diferenca',
    expected: 'Të pritshme',
    holidays: 'Festat',
    missing: 'Mungojnë',
    overtime: 'Jashtë orarit',
  },
  taskTypes: {
    epic: 'Epikë',
    feature: 'Funksionalitet',
    story: 'Histori',
    task: 'Detyrë',
    bug: 'Defekt',
  },
  yes: 'Po',
  no: 'Jo',
  none: 'Asnjë',
  total: 'Gjithsej',
  page: (page, pages) => `Faqja ${String(page)} nga ${String(pages)}`,
};

export const exportTexts: Record<Locale, ExportTexts> = { en: english, sq: albanian };
