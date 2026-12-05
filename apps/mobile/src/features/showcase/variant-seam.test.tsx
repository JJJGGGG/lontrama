import { render, screen } from '@testing-library/react-native';
import { ShowcaseEntry, ShowcaseScreen } from './variant-seam';

describe('the showcase seam in production', () => {
  it.each([
    ['ShowcaseEntry', ShowcaseEntry],
    ['ShowcaseScreen', ShowcaseScreen],
  ])('%s renders nothing', async (_name, Seam) => {
    await render(<Seam />);
    expect(screen.toJSON()).toBeNull();
  });
});
