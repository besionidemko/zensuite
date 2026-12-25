/** Command that creates the storage bucket for local development. Run: `pnpm storage:prepare`. */
import * as z from 'zod';
import { storageEnvironment, toStorageOptions } from './configuration.ts';
import { S3Storage } from './s3-storage.ts';

const options = toStorageOptions(z.object(storageEnvironment).parse(process.env));
await new S3Storage(options).createBucket();
process.stdout.write(`Bucket ${options.bucket} is ready.\n`);
