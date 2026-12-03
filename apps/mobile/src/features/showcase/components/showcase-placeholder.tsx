import { AppText } from '@/components/ui/app-text';

/** Searched for by the release check: it must never be in a production bundle. */
export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_DEVELOPMENT__';

/** Stands in for the component showcase until the design system work. */
export function ShowcasePlaceholder() {
  return (
    <AppText variant="body" tone="secondary" testID={BUILD_VARIANT_MARKER}>
      DEVELOPMENT
    </AppText>
  );
}
