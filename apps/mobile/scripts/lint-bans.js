// no-restricted-syntax selectors for the design tokens (.claude/rules/ui/design-tokens.md) and for
// opening links (.claude/rules/security.md). eslint.config.js decides which files get which.
// They catch accidents, not deliberate evasion: a value held in a variable passes.

// The one module allowed to open anything outside the app, such as an address in a maps app.
const EXTERNAL_LINKS_WRAPPER = 'src/utils/external-links.ts';

const COLOR_MESSAGE = 'Use a color role from useTokens(); colors live only in src/theme/.';
const SIZE_MESSAGE = 'Use a token from @/theme; sizes live only in src/theme/.';
const FONT_MESSAGE = 'Use a type role from @/theme; fonts live only in src/theme/.';
const LINK_MESSAGE = `Only ${EXTERNAL_LINKS_WRAPPER} may open links; user text never becomes a link.`;
const ROUTE_MESSAGE = `Navigate with \`router\` or href and a literal app path starting with /. ${LINK_MESSAGE}`;

const colorKeys = '/^(color|\\w+Color)$/';
const styleNumberKeys =
  '/^(fontSize|lineHeight|letterSpacing|padding\\w*|margin\\w*|gap|rowGap|columnGap|border\\w*(Radius|Width)|(min|max)?(Width|Height)|width|height|top|bottom|left|right|start|end|inset\\w*|elevation|shadowRadius|shadowOpacity|opacity)$/';
const sizeAttributes = '/^(size|\\w+Size|hitSlop|width|height|strokeWidth)$/';
// A number other than 0, as written in the source.
const nonZero = "[raw=/^\\.?[0-9]/][raw!='0']";
const branches = ':matches(ConditionalExpression, LogicalExpression)';

/** Where a literal can stand as the value of a style property or a JSX attribute. */
const propertyValues = (keys, literal) => [
  `Property[key.name=${keys}] > Literal.value${literal}`,
  `Property[key.name=${keys}] > ${branches}.value > Literal${literal}`,
];
const attributeValues = (names, literal) => [
  `JSXAttribute[name.name=${names}] > JSXExpressionContainer > Literal${literal}`,
  `JSXAttribute[name.name=${names}] > JSXExpressionContainer > ${branches} > Literal${literal}`,
];
const banAll = (message, selectors) => selectors.map((selector) => ({ selector, message }));

const tokenBans = [
  ...banAll(COLOR_MESSAGE, [
    'Literal[value=/^(#[0-9a-fA-F]{3,8}$|(rgb|hsl)a?\\()/]',
    'TemplateElement[value.raw=/^(#[0-9a-fA-F]{3}|(rgb|hsl)a?\\()/]',
    ...propertyValues(colorKeys, ''),
    `JSXAttribute[name.name=${colorKeys}] > Literal`,
    ...attributeValues(colorKeys, ''),
  ]),
  ...banAll(SIZE_MESSAGE, [
    ...propertyValues(styleNumberKeys, nonZero),
    `Property[key.name=${styleNumberKeys}] > UnaryExpression.value > Literal${nonZero}`,
    ...attributeValues(sizeAttributes, nonZero),
  ]),
  ...banAll(FONT_MESSAGE, ['Property[key.name=/^(fontFamily|fontWeight)$/] > Literal.value']),
];

// \x2F is a slash, which a selector's regular expression cannot contain.
const linkingSources = '/^(expo-(linking|web-browser)|react-native\\x2FLibraries\\x2FLinking)/';
const appPath = '/^\\x2F(?!\\x2F)/';
const navigation = "CallExpression[callee.object.name='router'][callee.property.name=/^(push|navigate|replace|dismissTo|prefetch)$/]";

const linkingBans = [
  ...banAll(LINK_MESSAGE, [
    "ImportDeclaration[source.value='react-native'] > ImportSpecifier[imported.name='Linking']",
    "ImportDeclaration[source.value='react-native'] > ImportNamespaceSpecifier",
    "ExportNamedDeclaration[source.value='react-native'] > ExportSpecifier[local.name='Linking']",
    "ExportAllDeclaration[source.value='react-native']",
    `:matches(ImportDeclaration, ExportNamedDeclaration, ExportAllDeclaration, ImportExpression)[source.value=${linkingSources}]`,
    `CallExpression[callee.name='require'][arguments.0.value=${linkingSources}]`,
    `TSExternalModuleReference > Literal[value=${linkingSources}]`,
    "MemberExpression[property.name='Linking']",
    "MemberExpression[property.value='Linking']",
    "ObjectPattern > Property[key.name='Linking']",
    "ObjectPattern > Property[key.value='Linking']",
    "JSXAttribute[name.name=/^dataDetectorTypes?$/]:not([value.value='none'])",
    "Property[key.name=/^dataDetectorTypes?$/]:not([value.value='none'])",
  ]),
  // expo-router opens an external URL given as a route, so routes are literal app paths.
  ...banAll(ROUTE_MESSAGE, [
    "ImportSpecifier[imported.name='useRouter']",
    "ImportSpecifier[imported.name='router'][local.name!='router']",
    `${navigation}:not([arguments.0.value=${appPath}])`,
    `JSXAttribute[name.name='href']:not([value.value=${appPath}])`,
  ]),
];

module.exports = { EXTERNAL_LINKS_WRAPPER, linkingBans, tokenBans };
