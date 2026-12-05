import { type ColorRoles, colorSchemes } from './colors';
import { type Elevation, elevationFor } from './tokens';

export type { ColorRoles, ColorScheme } from './colors';
export * from './icons';
export * from './tokens';

export type Tokens = { color: ColorRoles; elevation: Elevation };

const light: Tokens = { color: colorSchemes.light, elevation: elevationFor(colorSchemes.light.shadow) };

/**
 * The only way UI reads colors and elevation. Light only for now: dark mode adds a color set and
 * picks it here with useColorScheme(), and no component changes.
 */
export function useTokens(): Tokens {
  return light;
}
