import { STATUS_CODES } from 'node:http';
import type { ErrorResponse } from '@lontrama/contracts';
import { HttpException } from '@nestjs/common';

const isErrorStatus = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 400 && value <= 599;

// Nest's HttpException, and the http-errors Express raises (a malformed JSON body is a 400).
export function statusOf(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus();
  const status = (exception as { status?: unknown } | null)?.status;
  return isErrorStatus(status) ? status : 500;
}

export function errorType(exception: unknown): string {
  return exception instanceof Error ? (Object.getPrototypeOf(exception)?.constructor?.name ?? 'Error') : 'unknown';
}

// The message is the fixed text of the status, never the exception's own message.
export function errorBody(status: number, requestId: string): ErrorResponse {
  return { statusCode: status, message: STATUS_CODES[status] ?? 'Error', requestId };
}
