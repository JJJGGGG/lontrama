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

// pino-http calls a request "aborted" unless `!req.readableAborted && res.writableEnded`. The Lambda
// adapter builds a synthetic request that reads as aborted and never ends its response stream, so
// every successful request would be logged as "request aborted". For it, a response whose headers
// went out counts as completed.
export function completionMessage(_req: IncomingMessage, res: ServerResponse): string {
  return res.headersSent ? 'request completed' : 'request aborted';
}

export interface LoggerExtras {
  stream?: DestinationStream;
  // Overrides pino-http's text for a successful request (lambda.ts passes completionMessage).
  successMessage?: (req: IncomingMessage, res: ServerResponse) => string;
}

export function loggerParams(config: AppConfig, requestId: RequestIdOptions, extras: LoggerExtras = {}): Params {
  const options = {
    level: config.logLevel,
    genReqId: createRequestIdGenerator(requestId),
    serializers,
    redact,
    ...(extras.successMessage ? { customSuccessMessage: extras.successMessage } : {}),
  };
  return { pinoHttp: extras.stream ? [options, extras.stream] : options };
}
