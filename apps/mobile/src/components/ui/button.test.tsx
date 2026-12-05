import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { colorSchemes } from '@/theme/colors';
import { Button, type ButtonVariant } from './button';

const color = colorSchemes.light;
const labelColor = () => StyleSheet.flatten(screen.getByText('Guardar').props.style).color;

describe('Button', () => {
  it('is a labelled button that calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Guardar" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each<[ButtonVariant, string]>([
    ['primary', color.text.onAction],
    ['secondary', color.text.primary],
    ['tertiary', color.text.accent],
    ['destructive', color.status.danger.text],
  ])('colors the %s label from its role', async (variant, expected) => {
    await render(<Button label="Guardar" variant={variant} onPress={jest.fn()} />);
    expect(labelColor()).toBe(expected);
  });

  it.each<[ButtonVariant, object]>([
    ['primary', { backgroundColor: color.action.primary }],
    ['secondary', { borderColor: color.border.strong }],
    ['destructive', { borderColor: color.border.strong }],
  ])('draws the %s container', async (variant, style) => {
    await render(<Button label="Guardar" variant={variant} onPress={jest.fn()} />);
    expect(screen.getByRole('button')).toHaveStyle(style);
  });

  it('fills a disabled button, except the tertiary one', async () => {
    await render(<Button label="Guardar" onPress={jest.fn()} disabled />);
    expect(screen.getByRole('button')).toHaveStyle({ backgroundColor: color.surface.muted });
    await screen.rerender(<Button label="Guardar" variant="tertiary" onPress={jest.fn()} disabled />);
    expect(screen.getByRole('button')).not.toHaveStyle({ backgroundColor: color.surface.muted });
  });

  it('shows its icon, replaced by a busy spinner while loading', async () => {
    await render(<Button label="Guardar" icon="check" onPress={jest.fn()} />);
    const withIcon = JSON.stringify(screen.toJSON());
    expect(withIcon).not.toContain('ActivityIndicator');
    await screen.rerender(<Button label="Guardar" icon="check" onPress={jest.fn()} loading />);
    expect(screen.getByRole('button')).toBeBusy();
    expect(JSON.stringify(screen.toJSON())).toContain('ActivityIndicator');
  });

  it.each([{ disabled: true }, { loading: true }])('ignores presses with %o', async (state) => {
    const onPress = jest.fn();
    await render(<Button label="Guardar" onPress={onPress} {...state} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).toBeDisabled();
    expect(labelColor()).toBe(color.text.tertiary);
  });
});
