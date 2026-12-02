import { createQueryClient } from './QueryProvider';

describe('createQueryClient', () => {
  it('does not retry failed queries and keeps data fresh for 30 seconds', () => {
    const defaults = createQueryClient().getDefaultOptions().queries;
    expect(defaults).toMatchObject({ retry: false, staleTime: 30_000 });
  });
});
