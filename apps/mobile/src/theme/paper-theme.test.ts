import { colorSchemes } from './colors';
import { paperFontsFor, paperThemeFor } from './paper-theme';

const color = colorSchemes.light;
const leaves = (node: object): string[] =>
  Object.values(node).flatMap((value) => (typeof value === 'string' ? [value] : leaves(value)));

describe('paperThemeFor', () => {
  it('takes every color from the tokens, leaving none of Paper\'s defaults', () => {
    const tokens = new Set(leaves(color));
    expect(leaves(paperThemeFor(color).colors).filter((value) => !tokens.has(value))).toEqual([]);
  });
});

describe('paperFontsFor', () => {
  it('keeps the system font when no family is set', () => {
    expect(paperFontsFor(undefined).bodyLarge.fontFamily).toBe(paperThemeFor(color).fonts.bodyLarge.fontFamily);
  });

  it('applies a custom family to every Paper variant', () => {
    const families = Object.values(paperFontsFor('Custom')).map((font) => (font as { fontFamily: string }).fontFamily);
    expect(new Set(families)).toEqual(new Set(['Custom']));
  });
});
