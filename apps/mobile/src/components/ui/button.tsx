import { StyleSheet } from 'react-native';
import { Button as PaperButton } from 'react-native-paper';
import { minTouchTarget } from '@/theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export function Button({ label, onPress, disabled }: ButtonProps) {
  return (
    <PaperButton
      mode="contained"
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      accessibilityRole="button"
      style={styles.button}
      contentStyle={styles.content}>
      {label}
    </PaperButton>
  );
}

const styles = StyleSheet.create({
  button: { alignSelf: 'flex-start' },
  content: { minHeight: minTouchTarget },
});
