import type { IncomingMessage, ServerResponse } from 'node:http';
import { describe, expect, it } from 'vitest';
import { completionMessage, pathOf, serializers } from './logging';

describe('pathOf', () => {
  it.each([
    ['/health', '/health'],
    ['/health?token=abc', '/health'],
    ['/a/b?x=1&y=2#frag', '/a/b'],
    ['/a#frag', '/a'],
    ['', ''],
    [undefined, ''],
  ])('turns %s into %s', (url, expected) => {
    expect(pathOf(url)).toBe(expected);
  });
});

describe('serializers', () => {
  it('logs the request id, method and path only', () => {
    const req = {
      id: 'r1',
      method: 'POST',
      originalUrl: '/x?token=hidden',
      url: '/x',
      headers: { authorization: 'Bearer hidden', cookie: 'sid=hidden' },
      body: { field: 'hidden' },
    } as unknown as IncomingMessage;
    expect(serializers.req(req)).toEqual({ id: 'r1', method: 'POST', path: '/x' });
  });

  it('logs the status code only for a response', () => {
    const res = { statusCode: 201, getHeaders: () => ({ 'set-cookie': 'hidden' }) } as unknown as ServerResponse;
    expect(serializers.res(res)).toEqual({ statusCode: 201 });
  });

  it('logs the class name only for an error', () => {
    class DatabaseError extends Error {}
    expect(serializers.err(new DatabaseError('row 42 holds hidden data'))).toEqual({ type: 'DatabaseError' });
  });
});

describe('completionMessage', () => {
  const req = {} as IncomingMessage;

  it('calls a request completed once its response went out', () => {
    expect(completionMessage(req, { headersSent: true } as ServerResponse)).toBe('request completed');
  });

  it('still calls a request aborted when no response went out', () => {
    expect(completionMessage(req, { headersSent: false } as ServerResponse)).toBe('request aborted');
  });
});
