import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { borderWidth, type ColorRoles, type IconName, iconSize, minTouchTarget, radius, space, useTokens } from '@/theme';
import { AppText } from './app-text';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
};

function textColor(color: ColorRoles, variant: ButtonVariant, inactive: boolean): string {
  if (inactive) return color.text.tertiary;
  return {
    primary: color.text.onAction,
    secondary: color.text.primary,
    tertiary: color.text.accent,
    destructive: color.status.danger.text,
  }[variant];
}

function containerStyle(color: ColorRoles, variant: ButtonVariant, state: { pressed: boolean; inactive: boolean }) {
  const outlined = variant === 'secondary' || variant === 'destructive';
  const border = outlined && { borderWidth: borderWidth.thin, borderColor: color.border.strong };
  if (state.inactive) {
    const disabled = { backgroundColor: color.surface.muted, borderColor: color.surface.muted };
    return variant === 'tertiary' ? null : [border, disabled];
  }
  if (variant === 'primary') {
    return { backgroundColor: state.pressed ? color.action.primaryPressed : color.action.primary };
  }
  return [border, state.pressed && { backgroundColor: color.surface.muted }];
}

export function Button({ label, onPress, variant = 'primary', icon, disabled, loading, accessibilityHint }: ButtonProps) {
  const { color } = useTokens();
  const inactive = Boolean(disabled || loading);
  const foreground = textColor(color, variant, inactive);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: Boolean(loading) }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [styles.base, containerStyle(color, variant, { pressed, inactive })]}>
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator size="small" color={foreground} />
        ) : (
          icon && <MaterialCommunityIcons name={icon} size={iconSize.md} color={foreground} />
        )}
        <AppText variant="label" style={[styles.label, { color: foreground }]}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    minHeight: minTouchTarget,
    minWidth: minTouchTarget,
    paddingHorizontal: space[4],
    paddingVertical: space[2],
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: space[2], flexShrink: 1 },
  label: { flexShrink: 1, textAlign: 'center' },
});
