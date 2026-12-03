import { render, screen } from '@testing-library/react-native';
import { ShowcaseEntry } from './variant-seam';

describe('ShowcaseEntry in production', () => {
  it('renders nothing', async () => {
    await render(<ShowcaseEntry />);
    expect(screen.toJSON()).toBeNull();
  });
});
