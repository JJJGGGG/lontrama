// PLACEHOLDER VALUES, pending the visual identity. Colors are in colors.ts; every other value is
// here, one block per category.
import { Platform, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

/** 4pt scale. */
export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  6: 24,
  8: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;

export const borderWidth = {
  hairline: StyleSheet.hairlineWidth,
  thin: 1,
  thick: 2,
} as const;

export const iconSize = {
  sm: 16,
  md: 20,
  lg: 24,
  xl: 40,
} as const;

export const avatarSize = {
  sm: 24,
  md: 40,
  lg: 64,
} as const;

/** Height of a full-screen component previewed inside another screen (the dev showcase). */
export const previewHeight = 320;

/** Minimum touch target: 44pt on iOS, 48dp on Android. */
export const minTouchTarget = Platform.OS === 'ios' ? 44 : 48;

/** Undefined means the system font. A custom font also has to be loaded before it can be named here. */
export const fontFamily: string | undefined = undefined;

// Roboto has no 600 weight, so semibold roles map to 700 or 500 on Android.
const semibold: TextStyle['fontWeight'] = Platform.OS === 'ios' ? '600' : '700';
const emphasis: TextStyle['fontWeight'] = Platform.OS === 'ios' ? '600' : '500';

export const type = {
  display: { fontFamily, fontSize: 32, lineHeight: 40, fontWeight: semibold, fontVariant: ['tabular-nums'] },
  title: { fontFamily, fontSize: 22, lineHeight: 28, fontWeight: semibold },
  heading: { fontFamily, fontSize: 17, lineHeight: 22, fontWeight: semibold },
  body: { fontFamily, fontSize: 16, lineHeight: 22, fontWeight: '400' },
  bodyStrong: { fontFamily, fontSize: 16, lineHeight: 22, fontWeight: emphasis },
  amount: { fontFamily, fontSize: 16, lineHeight: 22, fontWeight: emphasis, fontVariant: ['tabular-nums'] },
  label: { fontFamily, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  caption: { fontFamily, fontSize: 12, lineHeight: 16, fontWeight: '400' },
} satisfies Record<string, TextStyle>;

export type TypeRole = keyof typeof type;

/** Max font scale for compact UI (badges, chips, tab labels). */
export const compactMaxFontScale = 1.4;

export type Elevation = Record<0 | 1 | 2, ViewStyle>;

/** The shadow color is a color role, so elevation is built from the active color set. */
export function elevationFor(shadowColor: string): Elevation {
  return {
    0: {},
    1: Platform.select<ViewStyle>({
      ios: { shadowColor, shadowOffset: { width: 0, height: 1 }, shadowRadius: 3, shadowOpacity: 0.08 },
      default: { shadowColor, elevation: 1 },
    }),
    2: Platform.select<ViewStyle>({
      ios: { shadowColor, shadowOffset: { width: 0, height: 4 }, shadowRadius: 12, shadowOpacity: 0.12 },
      default: { shadowColor, elevation: 4 },
    }),
  };
}
