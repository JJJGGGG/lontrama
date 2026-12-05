import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { space, useTokens } from '@/theme';
import { AppText } from './app-text';
import { useAnnouncement } from './use-announcement';

export function Loading({ label }: { label: string }) {
  const { color } = useTokens();
  useAnnouncement(label);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      accessibilityLiveRegion="polite"
      style={styles.root}>
      <ActivityIndicator size="large" color={color.text.secondary} />
      <AppText tone="secondary" style={styles.label}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: space[3], padding: space[6] },
  label: { textAlign: 'center' },
});
