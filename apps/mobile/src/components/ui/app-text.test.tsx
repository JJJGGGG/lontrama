import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { compactMaxFontScale, type } from '@/theme';
import { colorSchemes } from '@/theme/colors';
import { AppText, type TextTone } from './app-text';

const color = colorSchemes.light;
const styleOf = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style);

describe('AppText', () => {
  it('uses the body role and the primary color by default', async () => {
    await render(<AppText>Hola</AppText>);
    expect(styleOf('Hola')).toMatchObject({ ...type.body, color: color.text.primary });
  });

  it('never detects links or other data in its text', async () => {
    await render(<AppText>https://example.com</AppText>);
    expect(screen.getByText('https://example.com').props.dataDetectorType).toBe('none');
  });

  it('caps font scaling only when compact', async () => {
    await render(<AppText compact>Hola</AppText>);
    expect(screen.getByText('Hola').props.maxFontSizeMultiplier).toBe(compactMaxFontScale);
    await screen.rerender(<AppText>Hola</AppText>);
    expect(screen.getByText('Hola').props.maxFontSizeMultiplier).toBeUndefined();
  });

  it.each<[TextTone, string]>([
    ['accent', color.text.accent],
    ['danger', color.status.danger.text],
    ['onAction', color.text.onAction],
  ])('colors the %s tone from its role', async (tone, expected) => {
    await render(<AppText tone={tone}>Hola</AppText>);
    expect(styleOf('Hola')).toMatchObject({ color: expected });
  });
});
