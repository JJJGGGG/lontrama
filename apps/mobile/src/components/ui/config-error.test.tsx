import { render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ConfigError } from './config-error';

const metrics = { frame: { x: 0, y: 0, width: 320, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

describe('ConfigError', () => {
  it('shows the title, the reason and the hint', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ConfigError title="Bad config" hint="Fix the .env" reason="URL is not set" />
      </SafeAreaProvider>,
    );
    expect(screen.getByText('Bad config')).toBeTruthy();
    expect(screen.getByText('URL is not set')).toBeTruthy();
    expect(screen.getByText('Fix the .env')).toBeTruthy();
  });
});
