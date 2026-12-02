import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { isDevBuild } from '@/config/build';
import { useT } from '@/i18n';
import { color, radius, space } from '@/theme';
import { useCryptoSelfCheck } from '../hooks';
import { viewOf } from '../model';

/** Development builds only: release bundles render nothing and never run the check. */
export function CryptoSelfCheck() {
  return isDevBuild ? <SelfCheckResult /> : null;
}

function SelfCheckResult() {
  const t = useT();
  const { data } = useCryptoSelfCheck();
  const view = viewOf(data);
  const text = { running: t.selfCheck.running, ok: t.selfCheck.ok, failed: t.selfCheck.failed }[view];
  const tone = { running: 'secondary', ok: 'success', failed: 'danger' }[view] as 'secondary' | 'success' | 'danger';
  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <AppText variant="heading" accessibilityRole="header">
        {t.selfCheck.title}
      </AppText>
      <AppText tone={tone}>{data && !data.ok ? `${text}: ${data.check} (${data.errorClass})` : text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space[2],
    padding: space[4],
    borderRadius: radius.md,
    backgroundColor: color.surface.default,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.border.subtle,
  },
});
