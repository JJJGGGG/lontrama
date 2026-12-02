import { MD3LightTheme, type MD3Theme } from 'react-native-paper';
import { colorSchemes } from './colors';
import { radius } from './tokens';

const color = colorSchemes.light;

export const paperTheme: MD3Theme = {
  ...MD3LightTheme,
  roundness: radius.sm / 2,
  colors: {
    ...MD3LightTheme.colors,
    primary: color.action.primary,
    onPrimary: color.text.onAction,
    primaryContainer: color.surface.muted,
    onPrimaryContainer: color.text.primary,
    secondary: color.text.secondary,
    onSecondary: color.text.onAction,
    secondaryContainer: color.surface.muted,
    onSecondaryContainer: color.text.primary,
    background: color.background.canvas,
    onBackground: color.text.primary,
    surface: color.surface.default,
    onSurface: color.text.primary,
    surfaceVariant: color.surface.muted,
    onSurfaceVariant: color.text.secondary,
    outline: color.border.strong,
    outlineVariant: color.border.subtle,
    error: color.status.danger.text,
    onError: color.text.onAction,
    errorContainer: color.status.danger.surface,
    onErrorContainer: color.status.danger.text,
    inverseSurface: color.surface.inverse,
    inverseOnSurface: color.text.onInverse,
    backdrop: color.scrim,
  },
};
