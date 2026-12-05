import { StyleSheet, View } from 'react-native';
import { statusIcons } from '@/theme';
import { Button } from './button';
import { EmptyState } from './empty-state';
import { useAnnouncement } from './use-announcement';

type ErrorStateProps = {
  title: string;
  description?: string;
  retry?: { label: string; onPress: () => void };
};

export function ErrorState({ title, description, retry }: ErrorStateProps) {
  useAnnouncement(description ? `${title}. ${description}` : title);
  return (
    <View accessibilityLiveRegion="polite" style={styles.root}>
      <EmptyState
        icon={statusIcons.danger}
        iconTone="danger"
        title={title}
        description={description}
        action={retry && <Button label={retry.label} onPress={retry.onPress} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({ root: { flexGrow: 1 } });
