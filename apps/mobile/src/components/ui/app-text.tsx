import { Text, type TextProps } from 'react-native';
import { color, compactMaxFontScale, type, type TypeRole } from '@/theme';

export type TextTone = 'primary' | 'secondary' | 'tertiary' | 'danger' | 'success' | 'onAction' | 'onInverse';

const toneColor: Record<TextTone, string> = {
  primary: color.text.primary,
  secondary: color.text.secondary,
  tertiary: color.text.tertiary,
  danger: color.status.danger.text,
  success: color.status.success.text,
  onAction: color.text.onAction,
  onInverse: color.text.onInverse,
};

type AppTextProps = TextProps & {
  variant?: TypeRole;
  tone?: TextTone;
  /** Caps font scaling for compact UI such as badges and chips. */
  compact?: boolean;
};

export function AppText({ variant = 'body', tone = 'primary', compact, style, ...rest }: AppTextProps) {
  return (
    <Text
      maxFontSizeMultiplier={compact ? compactMaxFontScale : undefined}
      style={[type[variant], { color: toneColor[tone] }, style]}
      {...rest}
    />
  );
}
