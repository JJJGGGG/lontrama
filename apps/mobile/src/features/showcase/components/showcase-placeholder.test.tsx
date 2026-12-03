import { render, screen } from '@testing-library/react-native';
import { BUILD_VARIANT_MARKER, ShowcasePlaceholder } from './showcase-placeholder';

describe('ShowcasePlaceholder', () => {
  it('shows the development label, carrying the marker', async () => {
    await render(<ShowcasePlaceholder />);
    expect(screen.getByTestId(BUILD_VARIANT_MARKER)).toHaveTextContent('DEVELOPMENT');
  });
});
