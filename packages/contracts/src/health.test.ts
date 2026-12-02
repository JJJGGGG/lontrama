import { healthResponseSchema, type HealthResponse } from './index';

type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
// Compile-time check: if the inferred type changes, `tsc` fails here.
const typeIsExact: Equals<HealthResponse, { status: 'ok'; version: string }> = true;
void typeIsExact;

describe('healthResponseSchema', () => {
  it('accepts a valid payload', () => {
    expect(healthResponseSchema.parse({ status: 'ok', version: '1.2.3' })).toEqual({
      status: 'ok',
      version: '1.2.3',
    });
  });

  it('strips unknown keys instead of rejecting them', () => {
    const parsed = healthResponseSchema.parse({ status: 'ok', version: '1', uptime: 5 });
    expect(parsed).toEqual({ status: 'ok', version: '1' });
  });

  it.each([
    ['status is not ok', { status: 'down', version: '1' }],
    ['status is missing', { version: '1' }],
    ['status has the wrong type', { status: true, version: '1' }],
    ['version is empty', { status: 'ok', version: '' }],
    ['version is missing', { status: 'ok' }],
    ['version is a number', { status: 'ok', version: 1 }],
    ['payload is null', null],
    ['payload is a string', 'ok'],
  ])('rejects a payload where %s', (_name, payload) => {
    expect(healthResponseSchema.safeParse(payload).success).toBe(false);
  });
});
