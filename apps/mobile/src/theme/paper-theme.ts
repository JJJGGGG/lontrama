import { configureFonts, MD3LightTheme, type MD3Theme } from 'react-native-paper';
import type { ColorRoles } from './colors';
import { fontFamily, radius } from './tokens';

type PaperColors = MD3Theme['colors'];

function emphasisColors(color: ColorRoles) {
  return {
    primary: color.action.primary,
    onPrimary: color.text.onAction,
    primaryContainer: color.surface.muted,
    onPrimaryContainer: color.text.primary,
    secondary: color.text.secondary,
    onSecondary: color.text.onAction,
    secondaryContainer: color.surface.muted,
    onSecondaryContainer: color.text.primary,
    tertiary: color.text.accent,
    onTertiary: color.text.onAction,
    tertiaryContainer: color.surface.muted,
    onTertiaryContainer: color.text.primary,
    error: color.status.danger.text,
    onError: color.text.onAction,
    errorContainer: color.status.danger.surface,
    onErrorContainer: color.status.danger.text,
  } satisfies Partial<PaperColors>;
}

function surfaceColors(color: ColorRoles) {
  return {
    background: color.background.canvas,
    onBackground: color.text.primary,
    surface: color.surface.default,
    onSurface: color.text.primary,
    surfaceVariant: color.surface.muted,
    onSurfaceVariant: color.text.secondary,
    surfaceDisabled: color.surface.muted,
    onSurfaceDisabled: color.text.tertiary,
    outline: color.border.strong,
    outlineVariant: color.border.subtle,
    inverseSurface: color.surface.inverse,
    inverseOnSurface: color.text.onInverse,
    inversePrimary: color.text.onInverse,
    shadow: color.shadow,
    scrim: color.shadow,
    backdrop: color.scrim,
    elevation: {
      level0: color.noFill,
      level1: color.surface.default,
      level2: color.surface.default,
      level3: color.surface.default,
      level4: color.surface.default,
      level5: color.surface.default,
    },
  } satisfies Partial<PaperColors>;
}

/** Paper's own components follow the font token too. */
export function paperFontsFor(family: string | undefined): MD3Theme['fonts'] {
  return family ? configureFonts({ config: { fontFamily: family } }) : MD3LightTheme.fonts;
}

/** react-native-paper's MD3 theme, built from the tokens. */
export function paperThemeFor(color: ColorRoles): MD3Theme {
  return {
    ...MD3LightTheme,
    roundness: radius.sm / 2,
    fonts: paperFontsFor(fontFamily),
    colors: { ...MD3LightTheme.colors, ...emphasisColors(color), ...surfaceColors(color) },
  };
}
