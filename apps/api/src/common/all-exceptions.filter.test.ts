import { type ArgumentsHost, BadRequestException } from '@nestjs/common';
import type { PinoLogger } from 'nestjs-pino';
import { describe, expect, it, vi } from 'vitest';
import { AllExceptionsFilter } from './all-exceptions.filter';

function setup(requestId: unknown = 'r1') {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const error = vi.fn();
  const host = {
    switchToHttp: () => ({ getRequest: () => ({ id: requestId }), getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  const filter = new AllExceptionsFilter({ error } as unknown as PinoLogger);
  return { filter, host, json, status, error };
}

describe('AllExceptionsFilter', () => {
  it('answers 500 with the generic body and logs only the class name and status', () => {
    const { filter, host, json, status, error } = setup();
    filter.catch(new TypeError('row 42 holds hidden data'), host);
    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({ statusCode: 500, message: 'Internal Server Error', requestId: 'r1' });
    expect(error).toHaveBeenCalledWith({ type: 'TypeError', status: 500 }, 'Request failed');
  });

  it('answers a client error with its status, without logging it', () => {
    const { filter, host, json, status, error } = setup();
    filter.catch(new BadRequestException('hidden detail'), host);
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({ statusCode: 400, message: 'Bad Request', requestId: 'r1' });
    expect(error).not.toHaveBeenCalled();
  });

  it('falls back to "unknown" when the request has no id', () => {
    const { filter, host, json } = setup(null);
    filter.catch(new Error('x'), host);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ requestId: 'unknown' }));
  });
});
