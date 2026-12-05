import { elevationFor } from './tokens';

describe('elevationFor', () => {
  it('leaves level 0 flat', () => {
    expect(elevationFor('#123456')[0]).toEqual({});
  });

  it.each([1, 2] as const)('casts level %s in the given shadow color', (level) => {
    expect(elevationFor('#123456')[level]).toMatchObject({ shadowColor: '#123456' });
  });
});
