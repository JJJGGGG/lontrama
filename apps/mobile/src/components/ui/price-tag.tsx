import { StyleSheet, View } from 'react-native';
import type { Price } from '@/domain/price';
import { useT } from '@/i18n';
import { borderWidth, radius, space, useTokens } from '@/theme';
import { AppText } from './app-text';

export function PriceTag({ price }: { price: Price }) {
  const t = useT();
  const { color } = useTokens();
  return (
    <View style={[styles.tag, { borderColor: color.border.strong }]}>
      <AppText variant="label" tone="secondary" compact accessibilityLabel={t.price[price].spoken}>
        {t.price[price].short}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: space[2],
    paddingVertical: space[1],
    borderRadius: radius.sm,
    borderWidth: borderWidth.thin,
  },
});
