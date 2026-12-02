import type { IncomingMessage, ServerResponse } from 'node:http';
import { describe, expect, it, vi } from 'vitest';
import { createRequestIdGenerator, newRequestId, REQUEST_ID_HEADER } from './request-id';

function fakes(headers: Record<string, string> = {}) {
  const setHeader = vi.fn();
  return { req: { headers } as unknown as IncomingMessage, res: { setHeader } as unknown as ServerResponse, setHeader };
}

describe('createRequestIdGenerator', () => {
  it('generates an id and puts it in the response header', () => {
    const { req, res, setHeader } = fakes();
    const id = createRequestIdGenerator({ newId: () => 'generated' })(req, res);
    expect(id).toBe('generated');
    expect(setHeader).toHaveBeenCalledWith(REQUEST_ID_HEADER, 'generated');
  });

  it('ignores an X-Request-Id sent by the client', () => {
    const { req, res } = fakes({ 'x-request-id': 'forged' });
    expect(createRequestIdGenerator({ newId: () => 'generated' })(req, res)).toBe('generated');
  });

  it('prefers the platform id when there is one', () => {
    const { req, res } = fakes();
    const generate = createRequestIdGenerator({ newId: () => 'generated', fromRequest: () => 'platform-id' });
    expect(generate(req, res)).toBe('platform-id');
  });

  it('falls back to a generated id when the platform gives none', () => {
    const { req, res } = fakes();
    const generate = createRequestIdGenerator({ newId: () => 'generated', fromRequest: () => undefined });
    expect(generate(req, res)).toBe('generated');
  });
});

describe('newRequestId', () => {
  it('returns a different id each time', () => {
    expect(newRequestId()).not.toBe(newRequestId());
  });
});
