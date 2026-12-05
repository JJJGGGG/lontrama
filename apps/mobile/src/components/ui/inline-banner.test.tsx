import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, StyleSheet } from 'react-native';
import { colorSchemes } from '@/theme/colors';
import { type BannerTone, InlineBanner } from './inline-banner';

const color = colorSchemes.light;

describe('InlineBanner', () => {
  it.each<BannerTone>(['danger', 'warning', 'success'])('shows a %s message as an alert in its colors', async (tone) => {
    await render(<InlineBanner tone={tone} message="Aviso" />);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByText('Aviso').props.style).color).toBe(color.status[tone].text);
  });

  it('announces the message where live regions are not supported (iOS)', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    await render(<InlineBanner tone="success" message="Guardado" />);
    expect(announce).toHaveBeenCalledWith('Guardado');
  });

  it('offers its action', async () => {
    const onPress = jest.fn();
    await render(<InlineBanner tone="danger" message="Aviso" action={{ label: 'Reintentar', onPress }} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
