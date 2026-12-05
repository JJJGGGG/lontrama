import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { ErrorState } from './error-state';

describe('ErrorState', () => {
  it('shows what failed and offers a retry', async () => {
    const onPress = jest.fn();
    await render(<ErrorState title="No se pudo cargar" description="Sin conexión" retry={{ label: 'Reintentar', onPress }} />);
    expect(screen.getByRole('header', { name: 'No se pudo cargar' })).toBeTruthy();
    expect(screen.getByText('Sin conexión')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('announces the title with the description', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockClear();
    await render(<ErrorState title="No se pudo cargar" description="Sin conexión" />);
    expect(announce).toHaveBeenCalledWith('No se pudo cargar. Sin conexión');
  });

  it('works with a title alone', async () => {
    await render(<ErrorState title="No se pudo cargar" />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
