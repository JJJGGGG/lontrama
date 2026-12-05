import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n';
import { borderWidth, radius, space, useTokens } from '@/theme';
import { useHealth } from '../hooks';
import { HealthUnavailableError } from '../model';

export function HealthStatusCard() {
  const t = useT();
  const { data, error, isPending, refetch } = useHealth();
  const { color } = useTokens();

  return (
    <View style={[styles.card, { backgroundColor: color.surface.default, borderColor: color.border.subtle }]}>
      <AppText variant="heading" accessibilityRole="header">
        {t.health.title}
      </AppText>
      <View style={styles.status} accessibilityLiveRegion="polite">
        {isPending && <AppText tone="secondary">{t.health.checking}</AppText>}
        {data && (
          <>
            <AppText tone="success" variant="bodyStrong">
              {t.health.ok}
            </AppText>
            <AppText tone="secondary">{`${t.health.version}: ${data.version}`}</AppText>
          </>
        )}
        {error && (
          <AppText tone="danger">
            {error instanceof HealthUnavailableError ? t.health.problem[error.problem] : t.health.problem.server}
          </AppText>
        )}
      </View>
      {error && <Button label={t.health.retry} onPress={() => void refetch()} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space[2],
    padding: space[4],
    borderRadius: radius.md,
    borderWidth: borderWidth.hairline,
  },
  status: { gap: space[1] },
});
