/** Where the file of an export can be downloaded by the person who made it. */
export const exportAddress = (exportId: string) => `/api/report-exports/${exportId}/content`;
