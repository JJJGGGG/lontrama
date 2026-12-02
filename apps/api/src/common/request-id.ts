import type { IncomingMessage, ServerResponse } from 'node:http';

export const REQUEST_ID_HEADER = 'X-Request-Id';

export interface RequestIdOptions {
  newId: () => string;
  // The platform's own id (API Gateway's requestId in Lambda). It never comes from a client header.
  fromRequest?: (req: IncomingMessage) => string | undefined;
}

// A correlation id, not a key: it only has to be unique, so the Web Crypto UUID is enough.
export const newRequestId = (): string => globalThis.crypto.randomUUID();

// Never reads an incoming X-Request-Id: a client could forge ids to confuse log searches.
export function createRequestIdGenerator(options: RequestIdOptions) {
  return (req: IncomingMessage, res: ServerResponse): string => {
    const id = options.fromRequest?.(req) || options.newId();
    res.setHeader(REQUEST_ID_HEADER, id);
    return id;
  };
}
