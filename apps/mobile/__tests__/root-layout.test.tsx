import { render, screen } from '@testing-library/react-native';
import RootLayout from '@/app/_layout';
import { messages } from '@/i18n';

const mockLoadEnv = jest.fn();
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@/config/env', () => ({ loadEnv: () => mockLoadEnv() }));
jest.mock('expo-router', () => {
  const { Text: MockText } = require('react-native');
  return {
    Slot: () => <MockText>routes</MockText>,
    ThemeProvider: ({ children }: { children: unknown }) => children,
    DefaultTheme: { colors: {} },
  };
});

describe('RootLayout', () => {
  it('shows the configuration error instead of the app when the env is invalid', async () => {
    mockLoadEnv.mockReturnValue({ ok: false, reason: 'EXPO_PUBLIC_API_URL is not set' });
    await render(<RootLayout />);
    expect(screen.getByText(messages.es.config.title)).toBeTruthy();
    expect(screen.getByText('EXPO_PUBLIC_API_URL is not set')).toBeTruthy();
    expect(screen.queryByText('routes')).toBeNull();
  });

  it('renders the routes when the env is valid', async () => {
    mockLoadEnv.mockReturnValue({ ok: true, env: { apiUrl: 'http://api.test' } });
    await render(<RootLayout />);
    expect(screen.getByText('routes')).toBeTruthy();
    expect(screen.queryByText(messages.es.config.title)).toBeNull();
  });
});
