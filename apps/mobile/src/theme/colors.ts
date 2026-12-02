export type ColorScheme = 'light';

export type ColorRoles = {
  background: { canvas: string };
  surface: { default: string; muted: string; inverse: string };
  text: { primary: string; secondary: string; tertiary: string; onAction: string; onInverse: string };
  action: { primary: string; primaryPressed: string };
  border: { subtle: string; strong: string };
  status: {
    danger: { text: string; surface: string };
    success: { text: string; surface: string };
    warning: { text: string; surface: string };
  };
  scrim: string;
};

// Placeholder values: neutral greys, chosen only so the scaffold renders with enough contrast.
// The real palette comes with the design step and changes only this file. Roles are keyed by
// scheme so a `dark` entry can be added later without renaming.
export const colorSchemes: Record<ColorScheme, ColorRoles> = {
  light: {
    background: { canvas: '#F5F5F5' },
    surface: { default: '#FFFFFF', muted: '#EDEDED', inverse: '#1F1F1F' },
    text: {
      primary: '#1F1F1F',
      secondary: '#4A4A4A',
      tertiary: '#5C5C5C',
      onAction: '#FFFFFF',
      onInverse: '#FFFFFF',
    },
    action: { primary: '#2B2B2B', primaryPressed: '#000000' },
    border: { subtle: '#D4D4D4', strong: '#767676' },
    status: {
      danger: { text: '#B42318', surface: '#FDECEA' },
      success: { text: '#1B6B3A', surface: '#E7F5EC' },
      warning: { text: '#8A5A00', surface: '#FFF4E0' },
    },
    scrim: 'rgba(0, 0, 0, 0.4)',
  },
};
