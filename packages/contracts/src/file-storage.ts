/** What the platform needs from private file storage, whichever product provides it. */
export type StoredFile = { size: number; contentType: string };

export type FileStorage = {
  /** A short-lived address that accepts exactly this file: same type, same size. */
  createUpload: (
    storageKey: string,
    file: StoredFile,
  ) => Promise<{ url: string; headers: Record<string, string> }>;
  /** Stores a file that ZenSuite itself made. */
  save: (storageKey: string, content: Uint8Array, contentType: string) => Promise<void>;
  /** A short-lived address to download the file under its original name. */
  createDownload: (
    storageKey: string,
    options: { fileName: string; isInline: boolean },
  ) => Promise<string>;
  /** What is really stored, or nothing when the file never arrived. */
  describe: (storageKey: string) => Promise<StoredFile | undefined>;
  remove: (storageKey: string) => Promise<void>;
};
