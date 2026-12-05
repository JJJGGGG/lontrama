import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { minTouchTarget, space, useTokens } from '@/theme';
import { AppText } from './app-text';

type ListRowProps = {
  title: string;
  subtitle?: string;
  /** Decoration before and after the text. Not for controls: a pressable row speaks only its texts. */
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
};

export function ListRow({ title, subtitle, leading, trailing, onPress }: ListRowProps) {
  const { color } = useTokens();
  const content = (
    <>
      {leading}
      <View style={styles.texts}>
        <AppText variant="bodyStrong">{title}</AppText>
        {subtitle && <AppText tone="secondary">{subtitle}</AppText>}
      </View>
      {trailing}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.surface.muted }]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: minTouchTarget,
    paddingHorizontal: space[4],
    paddingVertical: space[3],
  },
  texts: { flex: 1 },
});
