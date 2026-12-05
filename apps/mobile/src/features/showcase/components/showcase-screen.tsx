import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { space } from '@/theme';
import { sample } from '../sample-text';
import { ContentSections } from './content-sections';
import { ControlsSections } from './controls-sections';
import { StateSections } from './state-sections';

/** Every shared component and its main variants, to see the effect of a token change on the phone. */
export function ShowcaseScreen() {
  return (
    <View style={styles.root}>
      <AppText variant="display" accessibilityRole="header">
        {sample.title}
      </AppText>
      <ControlsSections />
      <ContentSections />
      <StateSections />
    </View>
  );
}

const styles = StyleSheet.create({ root: { gap: space[6] } });
