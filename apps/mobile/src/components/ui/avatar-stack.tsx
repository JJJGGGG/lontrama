import { StyleSheet, View } from 'react-native';
import { avatarSize, radius, space, useTokens } from '@/theme';
import { AppText } from './app-text';
import { Avatar } from './avatar';

export const MAX_AVATARS = 5;

type AvatarStackProps = {
  names: string[];
  /** What these people are, spoken before their names. */
  label: string;
};

/** A compact row of avatars with "+N" for the rest. Screen readers hear every name. */
export function AvatarStack({ names, label }: AvatarStackProps) {
  const { color } = useTokens();
  if (names.length === 0) return null;
  const hidden = names.length - MAX_AVATARS;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${label}: ${names.join(', ')}`} style={styles.row}>
      {names.slice(0, MAX_AVATARS).map((name, index) => (
        // Names can repeat, and the row is never reordered in place.
        <Avatar key={index} size="sm" />
      ))}
      {hidden > 0 && (
        <View style={[styles.more, { backgroundColor: color.surface.muted }]}>
          <AppText variant="caption" tone="secondary" compact>{`+${hidden}`}</AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  more: {
    minWidth: avatarSize.sm,
    minHeight: avatarSize.sm,
    paddingHorizontal: space[1],
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
