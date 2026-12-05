import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { ListRow } from './list-row';

describe('ListRow', () => {
  it('shows its texts and decorations', async () => {
    await render(<ListRow title="Cena" subtitle="Viernes" leading={<Text>antes</Text>} trailing={<Text>después</Text>} />);
    for (const text of ['Cena', 'Viernes', 'antes', 'después']) expect(screen.getByText(text)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('is a button speaking title and subtitle when pressable', async () => {
    const onPress = jest.fn();
    await render(<ListRow title="Cena" subtitle="Viernes" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Cena, Viernes' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('speaks only the title without a subtitle', async () => {
    await render(<ListRow title="Cena" onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Cena' })).toBeTruthy();
  });
});
