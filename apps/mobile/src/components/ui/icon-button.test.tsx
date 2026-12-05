import { fireEvent, render, screen } from '@testing-library/react-native';
import { borderWidth } from '@/theme';
import { colorSchemes } from '@/theme/colors';
import { IconButton } from './icon-button';

const color = colorSchemes.light;

describe('IconButton', () => {
  it('speaks its label and calls onPress', async () => {
    const onPress = jest.fn();
    await render(<IconButton icon="close" accessibilityLabel="Cerrar" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ignores presses when disabled', async () => {
    const onPress = jest.fn();
    await render(<IconButton icon="close" accessibilityLabel="Cerrar" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar' }));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('shows a ring and tells screen readers when it is selected', async () => {
    await render(<IconButton icon="eye" accessibilityLabel="Ver" onPress={jest.fn()} selected />);
    expect(screen.getByRole('button')).toBeSelected();
    expect(screen.getByRole('button')).toHaveStyle({ borderWidth: borderWidth.thick, borderColor: color.border.strong });
  });

  it.each([
    [false, color.action.primary],
    [true, color.surface.muted],
  ])('fills the onAction tone (disabled: %s)', async (disabled, fill) => {
    await render(<IconButton icon="plus" accessibilityLabel="Crear" onPress={jest.fn()} tone="onAction" disabled={disabled} />);
    expect(screen.getByRole('button')).toHaveStyle({ backgroundColor: fill });
  });
});
