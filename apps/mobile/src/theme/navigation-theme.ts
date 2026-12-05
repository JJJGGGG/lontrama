import { DefaultTheme } from 'expo-router';
import type { ColorRoles } from './colors';

export function navigationThemeFor(color: ColorRoles): typeof DefaultTheme {
  return {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      primary: color.action.primary,
      background: color.background.canvas,
      card: color.surface.default,
      text: color.text.primary,
      border: color.border.subtle,
      notification: color.status.danger.text,
    },
  };
}
