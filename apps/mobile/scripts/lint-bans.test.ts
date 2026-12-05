import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { EXTERNAL_LINKS_WRAPPER } from './lint-bans';

const ui = 'src/components/ui/example.tsx';
const feature = 'src/features/health/components/example.tsx';
const seam = 'src/features/example/variant-seam.ts';
const variant = 'variants/development/features/showcase/example.tsx';
const styled = (style: string) => `export const style = { ${style} };`;
const element = (attributes: string) => `export const element = <View ${attributes} />;`;
const linking = "import { Linking } from 'react-native';\nexport const open = Linking;";

const COLOR = /Use a color role/;
const SIZE = /Use a token from/;
const FONT = /Use a type role/;
const LINK = /may open links/;
const ROUTE = /literal app path/;

type Rejected = [name: string, filePath: string, code: string, message: RegExp];
type Allowed = [name: string, filePath: string, code: string];

const rejected: Rejected[] = [
  ['a hex color', ui, "export const tint = '#ff0000';", COLOR],
  ['an rgb color', ui, "export const tint = 'rgba(0, 0, 0, 0.5)';", COLOR],
  ['a template color', ui, 'export const tint = (a: number) => `rgba(0, 0, 0, ${a})`;', COLOR],
  ['a named color', ui, styled("backgroundColor: 'red'"), COLOR],
  ['a named color in a ternary', ui, styled("color: on ? 'red' : theme.color"), COLOR],
  ['a color prop', feature, element('color="red"'), COLOR],
  ['a color prop in a ternary', feature, element("color={on ? 'red' : undefined}"), COLOR],
  ['a font size', ui, styled('fontSize: 14'), SIZE],
  ['spacing', feature, styled('paddingHorizontal: 12'), SIZE],
  ['spacing in a ternary', ui, styled('padding: on ? 4 : space[2]'), SIZE],
  ['a fallback margin', ui, styled('margin: gap ?? 12'), SIZE],
  ['a negative margin', ui, styled('marginTop: -4'), SIZE],
  ['a radius in a route', 'src/app/example.tsx', styled('borderRadius: 8'), SIZE],
  ['a size prop', ui, element('size={18}'), SIZE],
  ['a hit slop', ui, element('hitSlop={6}'), SIZE],
  ['a size in a variant', variant, styled('width: 20'), SIZE],
  ['a size in a seam', seam, styled('width: 20'), SIZE],
  ['a font weight', ui, styled("fontWeight: '700'"), FONT],
  ['a font family', ui, styled("fontFamily: 'Inter'"), FONT],
  ['a color set import by alias', ui, "import { colorSchemes } from '@/theme/colors';\nexport const all = colorSchemes;", /useTokens/],
  ['Linking', ui, linking, LINK],
  ['Linking in a utils module', 'src/utils/example.ts', linking, LINK],
  ['Linking in the theme', 'src/theme/example.ts', linking, LINK],
  ['Linking in a variant', variant, linking, LINK],
  ['a Linking re-export', ui, "export { Linking } from 'react-native';", LINK],
  ['a react-native star re-export', ui, "export * from 'react-native';", LINK],
  ['a react-native namespace import', ui, "import * as RN from 'react-native';\nexport const all = RN;", LINK],
  ['Linking as a member', ui, "export const open = require('react-native').Linking;", LINK],
  ['Linking as a computed member', ui, "export const open = require('react-native')['Linking'];", LINK],
  ['Linking destructured', ui, "export const { Linking: open } = require('react-native');", LINK],
  ['the deep Linking module', ui, "import L from 'react-native/Libraries/Linking/Linking';\nexport const open = L;", LINK],
  ['expo-linking', feature, "import * as links from 'expo-linking';\nexport const all = links;", LINK],
  ['expo-linking through require', ui, "export const links = require('expo-linking');", LINK],
  ['expo-web-browser', ui, "export const load = () => import('expo-web-browser');", LINK],
  ['data detection', ui, element('dataDetectorTypes="link"'), LINK],
  ['data detection in spread props', ui, "export const props = { dataDetectorType: 'all' };", LINK],
  ['a variable href', ui, element('href={url}'), ROUTE],
  ['an external href', ui, element('href="https://example.com"'), ROUTE],
  ['a protocol-relative href', ui, element('href="//example.com"'), ROUTE],
  ['a variable route', ui, "import { router } from 'expo-router';\nexport const go = (url: '/') => router.push(url);", ROUTE],
  ['useRouter', ui, "import { useRouter } from 'expo-router';\nexport const hook = useRouter;", ROUTE],
  ['a renamed router', ui, "import { router as nav } from 'expo-router';\nexport const all = nav;", ROUTE],
];

const allowed: Allowed[] = [
  ['tokens, flex and zero', ui, styled("gap: space[2], flex: 1, margin: 0, width: '100%'")],
  ['a token size prop', ui, element('size={iconSize.md} color={color.text.primary}')],
  ['non-style numbers in logic', 'src/domain/example.ts', styled('start: 1, end: 5')],
  ['turning detection off', ui, element('dataDetectorTypes="none"')],
  ['literal app routes', ui, "import { router } from 'expo-router';\nexport const go = () => router.replace('/showcase');"],
  ['a literal app href', ui, element('href="/showcase"')],
  ['literal values in the theme', 'src/theme/example.ts', styled("fontSize: 14, color: '#000000'")],
  ['Linking in the wrapper', EXTERNAL_LINKS_WRAPPER, linking],
  ['Linking in a test', 'src/components/ui/example.test.tsx', linking],
];

let messages: string[][] = [];

beforeAll(() => {
  const script = path.join(__dirname, 'lint-snippets.js');
  const input = JSON.stringify([...rejected, ...allowed].map(([, filePath, code]) => ({ filePath, code })));
  messages = JSON.parse(execFileSync(process.execPath, [script], { input, encoding: 'utf8' }));
}, 60_000);

describe('design token and linking lint bans', () => {
  it.each(rejected.map(([name, , , message], index) => [name, index, message] as const))(
    'rejects %s',
    (_name, index, message) => {
      expect(messages[index]?.join('\n')).toMatch(message);
    },
  );

  it.each(allowed.map(([name], index) => [name, rejected.length + index] as const))('allows %s', (_name, index) => {
    expect(messages[index]).toEqual([]);
  });
});
