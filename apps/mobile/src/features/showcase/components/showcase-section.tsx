import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Divider } from '@/components/ui/card';
import { space } from '@/theme';

/** One shared component, headed by its name. The test finds a section for every file in components/ui. */
export function ShowcaseSection({ name, children }: { name: string; children: ReactNode }) {
  return (
    <View testID={`showcase-${name}`} style={styles.section}>
      <AppText variant="title" accessibilityRole="header">
        {name}
      </AppText>
      {children}
      <Divider />
    </View>
  );
}

const styles = StyleSheet.create({ section: { gap: space[3] } });
