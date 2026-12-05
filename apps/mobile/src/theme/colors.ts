// PLACEHOLDER VALUES, pending the visual identity: a grey scale plus one placeholder blue.
// Every color of the app is in this file, named by role. theme/contrast.test.ts checks the pairs.

export type ColorScheme = 'light';

type StatusColors = { text: string; surface: string };

export type ColorRoles = {
  background: { canvas: string };
  surface: { default: string; muted: string; inverse: string };
  text: { primary: string; secondary: string; tertiary: string; accent: string; onAction: string; onInverse: string };
  action: { primary: string; primaryPressed: string };
  border: { subtle: string; strong: string };
  status: { danger: StatusColors; success: StatusColors; warning: StatusColors };
  shadow: string;
  scrim: string;
  /** For layers that must show what is behind them. */
  noFill: string;
};

// Keyed by scheme: dark mode is added as a second entry here and a switch in useTokens().
export const colorSchemes: Record<ColorScheme, ColorRoles> = {
  light: {
    background: { canvas: '#F5F5F5' },
    surface: { default: '#FFFFFF', muted: '#EDEDED', inverse: '#1F1F1F' },
    text: {
      primary: '#1F1F1F',
      secondary: '#4A4A4A',
      tertiary: '#5C5C5C',
      accent: '#1F4E99',
      onAction: '#FFFFFF',
      onInverse: '#FFFFFF',
    },
    action: { primary: '#2457A6', primaryPressed: '#1A4280' },
    border: { subtle: '#D4D4D4', strong: '#767676' },
    status: {
      danger: { text: '#B42318', surface: '#FDECEA' },
      success: { text: '#1B6B3A', surface: '#E7F5EC' },
      warning: { text: '#7D5100', surface: '#FFF4E0' },
    },
    shadow: '#000000',
    scrim: 'rgba(0, 0, 0, 0.4)',
    noFill: 'transparent',
  },
};
