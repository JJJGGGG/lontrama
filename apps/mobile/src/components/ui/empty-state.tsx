import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';
import { type IconName, iconSize, space, useTokens } from '@/theme';
import { AppText } from './app-text';

type EmptyStateProps = {
  icon: IconName;
  title: string;
  description?: string;
};

export function EmptyState({ icon, title, description }: EmptyStateProps) {
  const { color } = useTokens();
  return (
    <View style={styles.root}>
      <MaterialCommunityIcons name={icon} size={iconSize.xl} color={color.text.tertiary} />
      <AppText variant="heading" accessibilityRole="header" style={styles.center}>
        {title}
      </AppText>
      {description && (
        <AppText tone="secondary" style={styles.center}>
          {description}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: space[2], padding: space[6] },
  center: { textAlign: 'center' },
});
