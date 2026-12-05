import { fireEvent, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';
import { ConfirmDialog } from './confirm-dialog';

const dialog = (visible: boolean, onConfirm = jest.fn(), onCancel = jest.fn()) => (
  <PaperProvider>
    <ConfirmDialog
      visible={visible}
      title="¿Borrar?"
      message="No se puede deshacer"
      confirm={{ label: 'Borrar', onPress: onConfirm, variant: 'destructive' }}
      cancel={{ label: 'Cancelar', onPress: onCancel }}
    />
  </PaperProvider>
);

describe('ConfirmDialog', () => {
  it('asks the question and reports each answer', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    await render(dialog(true, onConfirm, onCancel));
    expect(screen.getByText('No se puede deshacer')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar' }));
    await fireEvent.press(screen.getByText('Cancelar'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('counts a tap outside as cancelling, spoken with the cancel label', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    await render(dialog(true, onConfirm, onCancel));
    const backdrop = screen.getByTestId('modal-backdrop', { includeHiddenElements: true });
    expect(backdrop.props.accessibilityLabel).toBe('Cancelar');
    await fireEvent.press(backdrop);
    expect(onCancel).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('shows nothing while hidden', async () => {
    await render(dialog(false));
    expect(screen.queryByText('¿Borrar?')).toBeNull();
  });
});
