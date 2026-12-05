import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { space, useTokens } from '@/theme';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  style?: ViewStyle;
};

export function Screen({ children, scroll, style }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const { color } = useTokens();
  const root = [styles.root, { backgroundColor: color.background.canvas }];
  const inner = [
    styles.padded,
    { paddingTop: insets.top + space[4], paddingBottom: insets.bottom + space[4] },
    style,
  ];
  if (scroll) {
    return (
      <ScrollView style={root} contentContainerStyle={inner}>
        {children}
      </ScrollView>
    );
  }
  return <View style={[...root, ...inner]}>{children}</View>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  padded: { paddingHorizontal: space[4], gap: space[4] },
});
