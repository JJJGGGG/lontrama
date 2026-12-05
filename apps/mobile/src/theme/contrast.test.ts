import { type ColorRoles, colorSchemes } from './colors';
import { paperThemeFor } from './paper-theme';

const TEXT = 4.5;
const NON_TEXT = 3;

function luminance(hex: string): number {
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) throw new Error(`Contrast needs an opaque #RRGGBB color, not ${hex}`);
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

type Pair = [text: string, background: string];

function read(color: ColorRoles, role: string): string {
  const value = role.split('.').reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], color);
  if (typeof value !== 'string') throw new Error(`Unknown color role ${role}`);
  return value;
}

const pageBackgrounds = ['background.canvas', 'surface.default', 'surface.muted'];
const statuses = ['danger', 'success', 'warning'];
const on = (text: string, backgrounds: string[]): Pair[] => backgrounds.map((background) => [text, background]);

/** Every background each text role may sit on. A new role is added here before it is used. */
const textPairs: Pair[] = [
  ...['text.primary', 'text.secondary', 'text.tertiary'].flatMap((text) => on(text, pageBackgrounds)),
  ...on('text.accent', [...pageBackgrounds, ...statuses.map((status) => `status.${status}.surface`)]),
  ...statuses.flatMap((status) => on(`status.${status}.text`, [...pageBackgrounds, `status.${status}.surface`])),
  ...on('text.onAction', ['action.primary', 'action.primaryPressed', 'status.danger.text']),
  ...on('text.onInverse', ['surface.inverse']),
];

const boundaryPairs: Pair[] = [
  ...on('border.strong', pageBackgrounds),
  ...on('action.primary', pageBackgrounds),
];

describe.each(Object.entries(colorSchemes))('%s color scheme contrast (WCAG AA)', (_scheme, color) => {
  it.each(textPairs)('%s on %s reaches 4.5:1', (text, background) => {
    expect(contrast(read(color, text), read(color, background))).toBeGreaterThanOrEqual(TEXT);
  });

  it.each(boundaryPairs)('the boundary %s on %s reaches 3:1', (boundary, background) => {
    expect(contrast(read(color, boundary), read(color, background))).toBeGreaterThanOrEqual(NON_TEXT);
  });

  it('has a pair for every text and background role', () => {
    const textRoles = [...Object.keys(color.text).map((key) => `text.${key}`), ...statuses.map((s) => `status.${s}.text`)];
    const backgrounds = [
      'background.canvas',
      ...Object.keys(color.surface).map((key) => `surface.${key}`),
      ...Object.keys(color.status).map((key) => `status.${key}.surface`),
    ];
    expect(textRoles.filter((role) => !textPairs.some(([text]) => text === role))).toEqual([]);
    expect(backgrounds.filter((role) => !textPairs.some(([, background]) => background === role))).toEqual([]);
    expect(Object.keys(color.status).sort()).toEqual([...statuses].sort());
  });

  const paper = paperThemeFor(color).colors;
  const paperPairs = [
    'primary', 'secondary', 'tertiary', 'error', 'primaryContainer', 'secondaryContainer',
    'tertiaryContainer', 'errorContainer', 'background', 'surface', 'surfaceVariant',
  ] as const;

  it.each(paperPairs)('Paper: the "on" color of %s reaches 4.5:1', (name) => {
    const onName = `on${name[0]?.toUpperCase()}${name.slice(1)}` as keyof typeof paper;
    expect(contrast(paper[onName] as string, paper[name])).toBeGreaterThanOrEqual(TEXT);
  });

  it('Paper: the inverse surface pair reaches 4.5:1', () => {
    expect(contrast(paper.inverseOnSurface, paper.inverseSurface)).toBeGreaterThanOrEqual(TEXT);
  });
});
