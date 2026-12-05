import { Text, type TextProps } from 'react-native';
import { type ColorRoles, compactMaxFontScale, type, type TypeRole, useTokens } from '@/theme';

export type TextTone = 'primary' | 'secondary' | 'tertiary' | 'accent' | 'danger' | 'success' | 'onAction' | 'onInverse';

const toneColor = (color: ColorRoles): Record<TextTone, string> => ({
  primary: color.text.primary,
  secondary: color.text.secondary,
  tertiary: color.text.tertiary,
  accent: color.text.accent,
  danger: color.status.danger.text,
  success: color.status.success.text,
  onAction: color.text.onAction,
  onInverse: color.text.onInverse,
});

// No dataDetectorType: text written by users never becomes a link or other detected data.
type AppTextProps = Omit<TextProps, 'dataDetectorType'> & {
  variant?: TypeRole;
  tone?: TextTone;
  /** Caps font scaling for compact UI such as badges and chips. */
  compact?: boolean;
};

export function AppText({ variant = 'body', tone = 'primary', compact, style, ...rest }: AppTextProps) {
  const { color } = useTokens();
  return (
    <Text
      maxFontSizeMultiplier={compact ? compactMaxFontScale : undefined}
      style={[type[variant], { color: toneColor(color)[tone] }, style]}
      {...rest}
      dataDetectorType="none"
    />
  );
}
