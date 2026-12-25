# File storage

Status: built and tested against SeaweedFS, which also runs locally. Not verified with another S3-compatible product.

Files people attach live in a private bucket. The API never handles their content: it signs an address that is valid for 15 minutes to upload one file of the agreed type and size, and one that is valid for 5 minutes to read it. After an upload, the API checks the stored file before the task shows it.

## Set up

1. Create a private bucket. Block all public access.
2. Create an access key that may read, write and delete objects in this bucket only.
3. Allow uploads from the browser with this CORS rule, using the address of ZenSuite:

   ```json
   [
     {
       "AllowedOrigins": ["https://<address>"],
       "AllowedMethods": ["PUT"],
       "AllowedHeaders": ["content-type"]
     }
   ]
   ```

4. Set these variables for the API and the worker, and restart them:

| Variable             | Value                                                        |
| -------------------- | ------------------------------------------------------------ |
| `STORAGE_ENDPOINT`   | Where the servers reach the storage                          |
| `STORAGE_PUBLIC_URL` | Where browsers reach it; must not be the address of ZenSuite |
| `STORAGE_BUCKET`     | The bucket's name                                            |
| `STORAGE_REGION`     | The bucket's region; `us-east-1` when the product has none   |
| `STORAGE_ACCESS_KEY` | The access key                                               |
| `STORAGE_SECRET_KEY` | Its secret; keep it in the secret store                      |

5. Give the web image `STORAGE_ORIGIN`, the scheme and host of `STORAGE_PUBLIC_URL`. Its content security policy allows uploads to no other place.

## Check it

- Attach an image to a task and open it. The address in the browser belongs to the storage, not to ZenSuite.
- Open the same address again after five minutes. The storage refuses it.

Files of tasks that are deleted for good are removed from the bucket by the worker, once a day.
