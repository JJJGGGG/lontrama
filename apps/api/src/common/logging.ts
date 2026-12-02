import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Params } from 'nestjs-pino';
import type { DestinationStream } from 'pino';
import type { AppConfig } from '../config/env';
import { createRequestIdGenerator, type RequestIdOptions } from './request-id';

type LoggedRequest = IncomingMessage & { id?: unknown; originalUrl?: string };

// The route path without the query string or fragment: a query can carry tokens.
export function pathOf(url: string | undefined): string {
  return (url ?? '').split(/[?#]/, 1)[0] ?? '';
}

// Serializers are an allowlist: only the fields built here reach the log, so a new header,
// body field or error property can't leak by default. Group content and agent traffic are plaintext
// at the server, so this matters most for them.
export const serializers = {
  req: (req: LoggedRequest) => ({ id: req.id, method: req.method, path: pathOf(req.originalUrl ?? req.url) }),
  res: (res: ServerResponse) => ({ statusCode: res.statusCode }),
  // The class name only: a message can carry row values or connection details (a pg error does).
  err: (err: Error) => ({ type: Object.getPrototypeOf(err)?.constructor?.name ?? 'Error' }),
};

// Belt and braces: the serializers above drop headers already.
const redact = ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'];

export function loggerParams(config: AppConfig, requestId: RequestIdOptions, stream?: DestinationStream): Params {
  const options = {
    level: config.logLevel,
    genReqId: createRequestIdGenerator(requestId),
    serializers,
    redact,
  };
  return { pinoHttp: stream ? [options, stream] : options };
}
