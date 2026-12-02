import { errorClassOf, viewOf } from './model';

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
    expect(viewOf({ ok: false, errorClass: 'TypeError' })).toBe('failed');
  });
});
