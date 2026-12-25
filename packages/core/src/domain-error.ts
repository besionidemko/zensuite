/** The one error type for expected failures. Apps translate its code for their transport. */
import type { ErrorCode } from '@zensuite/contracts';

export class DomainError extends Error {
  override readonly name = 'DomainError';
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}
