/** Creates session tokens and the hashes under which they are stored. */
import { createHash, randomBytes } from 'node:crypto';

const TOKEN_BYTES = 32;

export function createSessionToken() {
  return randomBytes(TOKEN_BYTES).toString('base64url');
}

/** Tokens are long and random, so one fast hash is enough; no salt or stretching is needed. */
export function hashSessionToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
