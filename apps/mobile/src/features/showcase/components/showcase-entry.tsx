import { router } from 'expo-router';
import { View } from 'react-native';
import { Button } from '@/components/ui/button';
import { sample } from '../sample-text';

/** Searched for by the release check: it must never be in a production bundle. */
export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_DEVELOPMENT__';

export function ShowcaseEntry() {
  return (
    <View testID={BUILD_VARIANT_MARKER}>
      <Button variant="secondary" icon="palette-outline" label={sample.open} onPress={() => router.push('/showcase')} />
    </View>
  );
}
