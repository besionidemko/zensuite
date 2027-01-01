/** Time reports on the screen, and the same reports as files. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  createExportSchema,
  exportParamsSchema,
  MAXIMUM_SHOWN_REPORT_ROWS,
  reportExportSchema,
  reportExportsSchema,
  reportQuerySchema,
  reportTableSchema,
  type FileStorage,
} from '@zensuite/contracts';
import {
  buildReport,
  createReportExport,
  downloadReportExport,
  listReportExports,
} from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

export const reportRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get(
    '/',
    { schema: { querystring: reportQuerySchema, response: { 200: reportTableSchema } } },
    (request) => buildReport(actorContextOf(request), request.query, MAXIMUM_SHOWN_REPORT_ROWS),
  );
};

export function exportRoutes(storage: FileStorage): FastifyPluginAsyncZod {
  return async (routes) => {
    routes.get('/', { schema: { response: { 200: reportExportsSchema } } }, async (request) => ({
      items: await listReportExports(actorContextOf(request)),
    }));

    /** Small reports are ready at once. Large ones are made in the background. */
    routes.post(
      '/',
      { schema: { body: createExportSchema, response: { 200: reportExportSchema } } },
      (request) => createReportExport(actorContextOf(request), storage, request.body),
    );

    /** Leads to an address that works for a few minutes, so it is safe to use as a link. */
    routes.get(
      '/:exportId/content',
      { schema: { params: exportParamsSchema } },
      async (request, reply) =>
        reply.redirect(
          await downloadReportExport(actorContextOf(request), storage, request.params.exportId),
        ),
    );
  };
}
