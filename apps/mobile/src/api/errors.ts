import type { ErrorResponse } from '@lontrama/contracts';

// Error messages are fixed texts: never the response body, which a server could fill with anything.

/** The request never produced a response: offline, DNS, refused connection or timeout. */
export class ApiNetworkError extends Error {
  override name = 'ApiNetworkError';
  constructor() {
    super('The API could not be reached');
  }
}

/** The API answered with a 4xx or 5xx. `error` is set only when the body matched the error contract. */
export class ApiResponseError extends Error {
  override name = 'ApiResponseError';
  constructor(
    readonly status: number,
    readonly error: ErrorResponse | undefined,
  ) {
    super(`The API answered with status ${status}`);
  }
}

/** The API answered 2xx, but the body did not match the contract schema. */
export class ApiContractError extends Error {
  override name = 'ApiContractError';
  constructor(readonly path: string) {
    super(`The response from ${path} does not match its contract`);
  }
}
