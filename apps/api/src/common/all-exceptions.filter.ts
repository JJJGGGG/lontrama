import { type ArgumentsHost, Catch, type ExceptionFilter, Inject } from '@nestjs/common';
import type { Request, Response } from 'express';
import { PinoLogger } from 'nestjs-pino';
import { errorBody, errorType, statusOf } from './errors';

// Every error leaves as the same body (ErrorResponse). Nothing from the exception is logged or
// returned except its class name and status: messages can carry request or row data.
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(@Inject(PinoLogger) private readonly logger: PinoLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<Request & { id?: unknown }>();
    const status = statusOf(exception);
    if (status >= 500) this.logger.error({ type: errorType(exception), status }, 'Request failed');
    http.getResponse<Response>().status(status).json(errorBody(status, String(req.id ?? 'unknown')));
  }
}
