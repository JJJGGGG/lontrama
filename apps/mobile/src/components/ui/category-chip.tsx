import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Category } from '@/domain/category';
import { useT } from '@/i18n';
import { borderWidth, categoryIcons, iconSize, minTouchTarget, radius, selectedIcon, space, useTokens } from '@/theme';
import { AppText } from './app-text';

/** With onPress the chip is a choice in a radio group; without it, a plain label that can't be selected. */
type CategoryChipProps = { category: Category } & (
  | { onPress: () => void; selected?: boolean }
  | { onPress?: never; selected?: never }
);

export function CategoryChip({ category, onPress, selected }: CategoryChipProps) {
  const t = useT();
  const { color } = useTokens();
  const label = t.category[category];
  // A pressable chip needs a visible boundary; a static one blends into its fill.
  const look = {
    backgroundColor: color.surface.muted,
    borderColor: onPress ? color.border.strong : color.surface.muted,
    borderWidth: selected ? borderWidth.thick : borderWidth.thin,
  };
  const content = (
    <>
      <MaterialCommunityIcons name={categoryIcons[category]} size={iconSize.sm} color={color.text.primary} />
      <AppText variant="label" compact>
        {label}
      </AppText>
      {selected && (
        <MaterialCommunityIcons testID="chip-selected" name={selectedIcon} size={iconSize.sm} color={color.text.primary} />
      )}
    </>
  );
  if (!onPress) return <View style={[styles.chip, look]}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: Boolean(selected) }}
      onPress={onPress}
      style={[styles.chip, styles.pressable, look]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space[1],
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.sm,
  },
  pressable: { minHeight: minTouchTarget },
});
