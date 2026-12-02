import { StyleSheet } from 'react-native';
import { space } from '@/theme';
import { AppText } from './app-text';
import { Screen } from './screen';

type ConfigErrorProps = {
  title: string;
  hint: string;
  /** A fixed developer-facing text from the config validation; it never includes the value. */
  reason: string;
};

export function ConfigError({ title, hint, reason }: ConfigErrorProps) {
  return (
    <Screen>
      <AppText variant="title" tone="danger" accessibilityRole="header">
        {title}
      </AppText>
      <AppText style={styles.text}>{reason}</AppText>
      <AppText tone="secondary" style={styles.text}>
        {hint}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({ text: { marginTop: space[1] } });
