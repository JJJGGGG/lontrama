import { fireEvent, render, screen } from '@testing-library/react-native';
import ShowcaseRoute from '@/app/showcase';
import { messages } from '@/i18n';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({ router: { replace: (href: string) => mockReplace(href) } }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

describe('showcase route in production', () => {
  it('offers only the way back home', async () => {
    await render(<ShowcaseRoute />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: messages.es.common.back }));
    expect(mockReplace).toHaveBeenCalledWith('/');
  });
});
