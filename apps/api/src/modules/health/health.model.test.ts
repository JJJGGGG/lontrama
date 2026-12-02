import { describe, expect, it } from 'vitest';
import { healthOk } from './health.model';

describe('healthOk', () => {
  it('builds the ok payload with the version', () => {
    expect(healthOk('0.0.1')).toEqual({ status: 'ok', version: '0.0.1' });
  });
});
