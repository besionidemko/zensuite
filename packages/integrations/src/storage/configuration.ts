/** The environment variables that connect an app to file storage. */
import * as z from 'zod';

export const storageEnvironment = {
  /** Where the apps reach the storage, which can be an internal address. */
  STORAGE_ENDPOINT: z.url({ protocol: /^https?$/ }),
  /** Where browsers reach it. A different origin than ZenSuite, so files can never act as it. */
  STORAGE_PUBLIC_URL: z.url({ protocol: /^https?$/ }),
  STORAGE_BUCKET: z.string().min(3),
  STORAGE_REGION: z.string().default('us-east-1'),
  STORAGE_ACCESS_KEY: z.string().min(1),
  STORAGE_SECRET_KEY: z.string().min(1),
};

export type StorageOptions = {
  endpoint: string;
  publicUrl: string;
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
};

type StorageEnvironment = {
  [Name in keyof typeof storageEnvironment]: z.infer<(typeof storageEnvironment)[Name]>;
};

export function toStorageOptions(values: StorageEnvironment): StorageOptions {
  return {
    endpoint: values.STORAGE_ENDPOINT,
    publicUrl: values.STORAGE_PUBLIC_URL,
    bucket: values.STORAGE_BUCKET,
    region: values.STORAGE_REGION,
    accessKeyId: values.STORAGE_ACCESS_KEY,
    secretAccessKey: values.STORAGE_SECRET_KEY,
  };
}
