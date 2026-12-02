import { errorClassOf, sameBytes, viewOf } from './model';

describe('errorClassOf', () => {
  it('returns the class name of an error', () => {
    expect(errorClassOf(new RangeError('x'))).toBe('RangeError');
  });

  it('falls back for non-errors and unusual names', () => {
    expect(errorClassOf('boom')).toBe('UnknownError');
    const odd = new Error('x');
    odd.name = 'has spaces & symbols';
    expect(errorClassOf(odd)).toBe('UnknownError');
  });
});

describe('viewOf', () => {
  it('is running until the result arrives, then ok or failed', () => {
    expect(viewOf(undefined)).toBe('running');
    expect(viewOf({ ok: true })).toBe('ok');
    expect(viewOf({ ok: false, check: 'wrap', errorClass: 'TypeError' })).toBe('failed');
  });
});

describe('sameBytes', () => {
  it('compares length and every byte', () => {
    expect(sameBytes(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBe(true);
    expect(sameBytes(new Uint8Array([1, 2]), new Uint8Array([1, 3]))).toBe(false);
    expect(sameBytes(new Uint8Array([1]), new Uint8Array([1, 2]))).toBe(false);
  });
});
