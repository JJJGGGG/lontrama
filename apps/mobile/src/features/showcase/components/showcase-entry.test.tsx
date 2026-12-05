import { fireEvent, render, screen } from '@testing-library/react-native';
import { sample } from '../sample-text';
import { BUILD_VARIANT_MARKER, ShowcaseEntry } from './showcase-entry';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (href: string) => mockPush(href) } }));

describe('ShowcaseEntry', () => {
  it('opens the showcase, carrying the build variant marker', async () => {
    await render(<ShowcaseEntry />);
    expect(screen.getByTestId(BUILD_VARIANT_MARKER)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: sample.open }));
    expect(mockPush).toHaveBeenCalledWith('/showcase');
  });
});
