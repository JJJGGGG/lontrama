import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { type } from '@/theme';
import { colorSchemes } from '@/theme/colors';
import { AppText, type TextTone } from './app-text';

const color = colorSchemes.light;
const styleOf = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style);

describe('AppText', () => {
  it('uses the body role and the primary color by default', async () => {
    await render(<AppText>Hola</AppText>);
    expect(styleOf('Hola')).toMatchObject({ ...type.body, color: color.text.primary });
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
