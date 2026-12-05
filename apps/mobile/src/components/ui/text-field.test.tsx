import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Linking } from 'react-native';
import { TextField } from './text-field';

const userText = 'https://example.com a@example.com +56 9 1234 5678';

describe('TextField', () => {
  it('is a labelled input that reports what is typed', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Título" value="" onChangeText={onChangeText} />);
    await fireEvent.changeText(screen.getByLabelText('Título'), 'Picnic');
    expect(onChangeText).toHaveBeenCalledWith('Picnic');
  });

  it('shows the helper, replaced by the error', async () => {
    await render(<TextField label="Título" value="" onChangeText={jest.fn()} helper="Corto" />);
    expect(screen.getByText('Corto')).toBeTruthy();
    await screen.rerender(<TextField label="Título" value="" onChangeText={jest.fn()} helper="Corto" error="Falta" />);
    expect(screen.getByText('Falta')).toBeTruthy();
    expect(screen.queryByText('Corto')).toBeNull();
  });

  it('announces the error, not the helper', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockClear();
    await render(<TextField label="Título" value="" onChangeText={jest.fn()} helper="Corto" />);
    expect(announce).not.toHaveBeenCalled();
    await screen.rerender(<TextField label="Título" value="" onChangeText={jest.fn()} error="Falta" />);
    expect(announce).toHaveBeenCalledWith('Falta');
  });

  it('lets the input text scale freely', async () => {
    await render(<TextField label="Título" value="Picnic" onChangeText={jest.fn()} />);
    expect(screen.getByDisplayValue('Picnic').props.maxFontSizeMultiplier).toBe(0);
  });

  it.each([false, true])('never turns user text into links (multiline: %s)', async (multiline) => {
    const openURL = jest.spyOn(Linking, 'openURL');
    await render(<TextField label="Notas" value={userText} onChangeText={jest.fn()} multiline={multiline} />);
    const input = screen.getByDisplayValue(userText);
    expect(input.props.dataDetectorTypes).toBe('none');
    await fireEvent.press(input);
    expect(screen.queryByRole('link')).toBeNull();
    expect(openURL).not.toHaveBeenCalled();
  });
});
