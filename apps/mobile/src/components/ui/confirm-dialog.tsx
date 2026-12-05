import { ScrollView, StyleSheet, View } from 'react-native';
import { Modal, Portal } from 'react-native-paper';
import { radius, space, useTokens } from '@/theme';
import { AppText } from './app-text';
import { Button } from './button';

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirm: { label: string; onPress: () => void; variant?: 'primary' | 'destructive' };
  cancel: { label: string; onPress: () => void };
};

/** Dismissing the dialog, by the back button or a tap outside, counts as cancelling. */
export function ConfirmDialog({ visible, title, message, confirm, cancel }: ConfirmDialogProps) {
  const { color } = useTokens();
  return (
    <Portal>
      {/* Not Paper's Dialog: it can't translate the backdrop's spoken label. */}
      <Modal
        visible={visible}
        onDismiss={cancel.onPress}
        overlayAccessibilityLabel={cancel.label}
        contentContainerStyle={[styles.dialog, { backgroundColor: color.surface.default }]}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <AppText variant="title" accessibilityRole="header">
            {title}
          </AppText>
          <AppText tone="secondary">{message}</AppText>
        </ScrollView>
        <View style={styles.actions}>
          <Button variant="tertiary" label={cancel.label} onPress={cancel.onPress} />
          <Button variant={confirm.variant} label={confirm.label} onPress={confirm.onPress} />
        </View>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  dialog: { margin: space[6], padding: space[6], gap: space[4], borderRadius: radius.lg, maxHeight: '80%' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: space[3] },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: space[2] },
});
