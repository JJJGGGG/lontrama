import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, space } from '@/theme';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  style?: ViewStyle;
};

export function Screen({ children, scroll, style }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const inner = [
    styles.padded,
    { paddingTop: insets.top + space[4], paddingBottom: insets.bottom + space[4] },
    style,
  ];
  if (scroll) {
    return (
      <ScrollView style={styles.root} contentContainerStyle={inner}>
        {children}
      </ScrollView>
    );
  }
  return <View style={[styles.root, ...inner]}>{children}</View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.background.canvas },
  padded: { paddingHorizontal: space[4], gap: space[4] },
});
