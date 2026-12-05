import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';
import { avatarPlaceholderIcon, avatarSize, borderWidth, radius, useTokens } from '@/theme';

type AvatarProps = {
  size?: keyof typeof avatarSize;
  /** Spoken name. Leave it out when the name is written next to the avatar, which is then decoration. */
  name?: string;
};

/** A placeholder figure until the otter illustration exists. There are no user photos. */
export function Avatar({ size = 'md', name }: AvatarProps) {
  const { color } = useTokens();
  const side = avatarSize[size];
  return (
    <View
      accessible={Boolean(name)}
      accessibilityRole={name ? 'image' : undefined}
      accessibilityLabel={name}
      style={[
        styles.base,
        { width: side, height: side, backgroundColor: color.surface.muted, borderColor: color.border.strong },
      ]}>
      <MaterialCommunityIcons name={avatarPlaceholderIcon} size={side / 2} color={color.text.secondary} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: borderWidth.thin },
});
