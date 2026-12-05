// PLACEHOLDER VALUES, pending the visual identity: the icons that carry meaning.
import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import type { Category } from '@/domain/category';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export const statusIcons = {
  danger: 'alert-circle-outline',
  warning: 'alert-outline',
  success: 'check-circle-outline',
} satisfies Record<string, IconName>;

export const categoryIcons: Record<Category, IconName> = {
  food: 'silverware-fork-knife',
  outdoors: 'pine-tree',
  culture: 'drama-masks',
};

export const planIcons = {
  when: 'calendar',
  where: 'map-marker-outline',
} satisfies Record<string, IconName>;

export const selectedIcon: IconName = 'check';

/** Stands in until the otter illustration exists; only components/ui/avatar.tsx uses it. */
export const avatarPlaceholderIcon: IconName = 'account';
