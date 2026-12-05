import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { iconSize, radius, space, statusIcons, useTokens } from '@/theme';
import { AppText } from './app-text';
import { Button } from './button';

export type BannerTone = keyof typeof statusIcons;

type InlineBannerProps = {
  tone: BannerTone;
  message: string;
  action?: { label: string; onPress: () => void };
};

export function InlineBanner({ tone, message, action }: InlineBannerProps) {
  const { color } = useTokens();
  const status = color.status[tone];

  // accessibilityLiveRegion is Android only, so iOS needs an explicit announcement.
  useEffect(() => {
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  return (
    <View accessibilityLiveRegion="polite" style={[styles.base, { backgroundColor: status.surface }]}>
      <MaterialCommunityIcons name={statusIcons[tone]} size={iconSize.md} color={status.text} />
      {/* The role sits on the text: grouping the whole banner would hide its button. */}
      <AppText accessibilityRole="alert" style={[styles.message, { color: status.text }]}>{message}</AppText>
      {action && (
        <View style={styles.action}>
          <Button variant="tertiary" label={action.label} onPress={action.onPress} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingLeft: space[3],
    paddingRight: space[1],
    paddingVertical: space[1],
    borderRadius: radius.md,
  },
  message: { flex: 1, paddingVertical: space[2] },
  action: { maxWidth: '50%' },
});
