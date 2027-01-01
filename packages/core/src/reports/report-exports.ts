/** Exports of reports: small ones are ready at once, large ones follow from the worker. */
import { randomUUID } from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import type {
  CreateExport,
  ExportFormat,
  FileStorage,
  ReportExport,
  ReportQuery,
} from '@zensuite/contracts';
import { reportExports, users } from '@zensuite/db';
import { recordAuditEvent } from '../audit/record-audit-event.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { buildReport } from './build-report.ts';
import { sumEntries } from './entries-report.ts';
import { contentTypeOf, fileNameOf, writeReportFile } from './files/write-report-file.ts';

/** Up to this many entries, people wait for the file. It takes well below a second. */
const MAXIMUM_IMMEDIATE_ENTRIES = 1000;
/** A year of the whole company fits. A PDF is for printing, so much less makes sense. */
const maximumEntries: Record<ExportFormat, number> = { xlsx: 250_000, csv: 250_000, pdf: 10_000 };
const SHOWN_EXPORTS = 10;

export type ExportRow = typeof reportExports.$inferSelect;

const toReportExport = ({ id, format, report, status, createdAt }: ExportRow): ReportExport => ({
  ...{ id, format, report, status },
  createdAt: createdAt.toISOString(),
});

/** Builds the report with the rights of the person who asked, and stores the file. */
export async function storeExportFile(
  context: ActorContext,
  storage: FileStorage,
  { report, format, storageKey }: Pick<ExportRow, 'report' | 'format' | 'storageKey'>,
) {
  const [person] = await context.database
    .select({ locale: users.locale })
    .from(users)
    .where(eq(users.id, context.actor.userId));
  const table = await buildReport(context, report);
  const file = await writeReportFile(table, { report, format, locale: person?.locale ?? 'en' });
  await storage.save(storageKey, file, contentTypeOf[format]);
}

/** Only the list of entries grows without limit. All other reports have few rows. */
async function countRows(context: ActorContext, report: ReportQuery, format: ExportFormat) {
  if (report.kind !== 'entries') return 0;
  const { entries } = await sumEntries(context, report);
  if (entries > maximumEntries[format]) {
    throw new DomainError(
      'export_too_large',
      'This export is too large. Choose a shorter period, or Excel or CSV instead of PDF.',
    );
  }
  return entries;
}

export async function createReportExport(
  context: ActorContext,
  storage: FileStorage,
  { format, report }: { format: CreateExport['format']; report: ReportQuery },
): Promise<ReportExport> {
  const { database, actor, requestId } = context;
  const isImmediate = (await countRows(context, report, format)) <= MAXIMUM_IMMEDIATE_ENTRIES;
  const storageKey = `exports/${randomUUID()}`;
  // Written before the export exists, so the worker never picks up one that is being made.
  if (isImmediate) await storeExportFile(context, storage, { report, format, storageKey });

  return database.transaction(async (transaction) => {
    const [created] = await transaction
      .insert(reportExports)
      .values({
        ...{ format, report, storageKey, userId: actor.userId },
        status: isImmediate ? 'ready' : 'waiting',
      })
      .returning();
    if (!created) throw new Error('The export was not created.');
    await recordAuditEvent(transaction, {
      action: 'report.exported',
      requestId,
      actorId: actor.userId,
      after: { format, ...report },
    });
    return toReportExport(created);
  });
}

export async function listReportExports({ database, actor }: ActorContext) {
  const rows = await database
    .select()
    .from(reportExports)
    .where(eq(reportExports.userId, actor.userId))
    .orderBy(desc(reportExports.id))
    .limit(SHOWN_EXPORTS);
  return rows.map(toReportExport);
}

export async function downloadReportExport(
  { database, actor }: ActorContext,
  storage: FileStorage,
  exportId: string,
) {
  const [found] = await database
    .select()
    .from(reportExports)
    .where(and(eq(reportExports.id, exportId), eq(reportExports.userId, actor.userId)));
  if (found?.status !== 'ready') {
    throw new DomainError('not_found', 'This export does not exist anymore, or it is not ready.');
  }
  const { storageKey, report, format } = found;
  const fileName = fileNameOf(report, format);
  return storage.createDownload(storageKey, { fileName, isInline: false });
}
