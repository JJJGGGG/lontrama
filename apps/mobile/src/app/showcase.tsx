import { router } from 'expo-router';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { ShowcaseScreen } from '@/features/showcase';
import { useT } from '@/i18n';

/** Reached with lontrama://showcase too. In production the showcase is empty, leaving the way back. */
export default function ShowcaseRoute() {
  const t = useT();
  return (
    <Screen scroll>
      <Button variant="tertiary" icon="arrow-left" label={t.common.back} onPress={() => router.replace('/')} />
      <ShowcaseScreen />
    </Screen>
  );
}
