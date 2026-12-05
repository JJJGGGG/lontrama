import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Slot, ThemeProvider } from 'expo-router';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ConfigError } from '@/components/ui/config-error';
import { loadEnv } from '@/config/env';
import { ApiClientProvider } from '@/hooks/api-client';
import { QueryProvider } from '@/hooks/QueryProvider';
import { useT } from '@/i18n';
import { useTokens } from '@/theme';
import { navigationThemeFor } from '@/theme/navigation-theme';
import { paperThemeFor } from '@/theme/paper-theme';

export default function RootLayout() {
  const t = useT();
  const env = loadEnv();
  const { color } = useTokens();

  return (
    <SafeAreaProvider>
      <PaperProvider settings={{ icon: (props) => <MaterialCommunityIcons {...props} /> }} theme={paperThemeFor(color)}>
        <ThemeProvider value={navigationThemeFor(color)}>
          {env.ok ? (
            <QueryProvider>
              <ApiClientProvider baseUrl={env.env.apiUrl}>
                <Slot />
              </ApiClientProvider>
            </QueryProvider>
          ) : (
            <ConfigError title={t.config.title} hint={t.config.hint} reason={env.reason} />
          )}
        </ThemeProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
