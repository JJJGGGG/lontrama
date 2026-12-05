import { colorSchemes } from './colors';
import { navigationThemeFor } from './navigation-theme';

jest.mock('expo-router', () => ({ DefaultTheme: { colors: {} } }));

describe('navigationThemeFor', () => {
  it('maps the navigation colors from the given color set', () => {
    const color = colorSchemes.light;
    expect(navigationThemeFor(color).colors).toEqual({
      primary: color.action.primary,
      background: color.background.canvas,
      card: color.surface.default,
      text: color.text.primary,
      border: color.border.subtle,
      notification: color.status.danger.text,
    });
  });
});
