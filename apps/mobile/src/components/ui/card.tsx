import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { borderWidth, radius, space, useTokens } from '@/theme';

type CardProps = {
  children: ReactNode;
  variant?: 'default' | 'raised';
  radiusSize?: 'md' | 'lg';
  style?: ViewStyle;
};

export function Card({ children, variant = 'default', radiusSize = 'md', style }: CardProps) {
  const { color, elevation } = useTokens();
  return (
    <View
      style={[
        styles.base,
        { borderRadius: radius[radiusSize], backgroundColor: color.surface.default, borderColor: color.border.subtle },
        elevation[variant === 'raised' ? 2 : 1],
        style,
      ]}>
      {children}
    </View>
  );
}

export function Divider({ inset }: { inset?: boolean }) {
  const { color } = useTokens();
  return <View style={[styles.divider, { backgroundColor: color.border.subtle }, inset && styles.inset]} />;
}

const styles = StyleSheet.create({
  base: { gap: space[2], padding: space[4], borderWidth: borderWidth.hairline },
  divider: { height: borderWidth.hairline },
  inset: { marginLeft: space[4] },
});
