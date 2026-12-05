import { fireEvent, render, screen } from '@testing-library/react-native';
import { categories } from '@/domain/category';
import { messages } from '@/i18n';
import { colorSchemes } from '@/theme/colors';
import { CategoryChip } from './category-chip';

const t = messages.es.category;

describe('CategoryChip', () => {
  it.each(categories)('names the %s category', async (category) => {
    await render(<CategoryChip category={category} />);
    expect(screen.getByText(t[category])).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('is a radio choice when pressable', async () => {
    const onPress = jest.fn();
    await render(<CategoryChip category="food" onPress={onPress} />);
    expect(screen.getByRole('radio', { name: t.food })).not.toBeChecked();
    expect(screen.getByRole('radio')).toHaveStyle({ borderColor: colorSchemes.light.border.strong });
    expect(screen.queryByTestId('chip-selected', { includeHiddenElements: true })).toBeNull();
    await fireEvent.press(screen.getByRole('radio'));
    expect(onPress).toHaveBeenCalledTimes(1);
    await screen.rerender(<CategoryChip category="food" onPress={onPress} selected />);
    expect(screen.getByRole('radio')).toBeChecked();
    expect(screen.getByTestId('chip-selected', { includeHiddenElements: true })).toBeTruthy();
  });
});
