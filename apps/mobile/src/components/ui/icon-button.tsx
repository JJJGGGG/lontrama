import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet } from 'react-native';
import { borderWidth, type ColorRoles, type IconName, iconSize, minTouchTarget, radius, useTokens } from '@/theme';

type IconButtonProps = {
  icon: IconName;
  /** Required: icon-only controls need a spoken label. */
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
  tone?: 'standard' | 'onAction';
};

function iconColor(color: ColorRoles, tone: 'standard' | 'onAction', disabled: boolean): string {
  if (disabled) return color.text.tertiary;
  return tone === 'onAction' ? color.text.onAction : color.text.secondary;
}

export function IconButton({ icon, accessibilityLabel, onPress, disabled, selected, tone = 'standard' }: IconButtonProps) {
  const { color } = useTokens();
  const pressedFill = tone === 'onAction' ? color.action.primaryPressed : color.surface.muted;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled), selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        // A ring, so the selected state doesn't depend on color alone.
        selected && { borderWidth: borderWidth.thick, borderColor: color.border.strong },
        tone === 'onAction' && { backgroundColor: color.action.primary },
        pressed && { backgroundColor: pressedFill },
        disabled && tone === 'onAction' && { backgroundColor: color.surface.muted },
      ]}>
      <MaterialCommunityIcons name={icon} size={iconSize.lg} color={iconColor(color, tone, Boolean(disabled))} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
