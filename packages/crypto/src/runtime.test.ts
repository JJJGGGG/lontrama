import { generateGroupKey } from './keys';
import { ready } from './runtime';

describe('ready', () => {
  it('guards use before ready()', async () => {
    jest.resetModules();
    const fresh = await import('./keys');
    expect(() => fresh.generateGroupKey()).toThrow('not ready');
  });

  it('allows use after ready()', async () => {
    await ready();
    expect(generateGroupKey()).toHaveLength(32);
  });
});
