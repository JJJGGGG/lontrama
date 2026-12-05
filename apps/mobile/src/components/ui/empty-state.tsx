import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { type IconName, iconSize, space, useTokens } from '@/theme';
import { AppText } from './app-text';

type EmptyStateProps = {
  icon: IconName;
  title: string;
  description?: string;
  iconTone?: 'neutral' | 'danger';
  /** What the user can do about it, below the texts. */
  action?: ReactNode;
};

export function EmptyState({ icon, title, description, iconTone = 'neutral', action }: EmptyStateProps) {
  const { color } = useTokens();
  const iconColor = iconTone === 'danger' ? color.status.danger.text : color.text.tertiary;
  return (
    <View style={styles.root}>
      <MaterialCommunityIcons name={icon} size={iconSize.xl} color={iconColor} />
      <AppText variant="heading" accessibilityRole="header" style={styles.center}>
        {title}
      </AppText>
      {description && (
        <AppText tone="secondary" style={styles.center}>
          {description}
        </AppText>
      )}
      {action && <View>{action}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: space[2], padding: space[6] },
  center: { textAlign: 'center' },
});
