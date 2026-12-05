import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { useHealth } from '../hooks';
import { HealthUnavailableError } from '../model';

export function HealthStatusCard() {
  const t = useT();
  const { data, error, isPending, refetch } = useHealth();

  return (
    <Card>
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
    </Card>
  );
}

const styles = StyleSheet.create({
  status: { gap: space[1] },
});
