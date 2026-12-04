import { AppText } from '@/components/ui/app-text';
import { Screen } from '@/components/ui/screen';
import { HealthStatusCard } from '@/features/health';
import { ShowcaseEntry } from '@/features/showcase';
import { useT } from '@/i18n';

export default function HomeScreen() {
  const t = useT();
  return (
    <Screen scroll>
      <AppText variant="display" accessibilityRole="header">
        {t.home.title}
      </AppText>
      <HealthStatusCard />
      <ShowcaseEntry />
    </Screen>
  );
}
