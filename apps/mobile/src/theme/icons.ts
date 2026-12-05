// PLACEHOLDER VALUES, pending the visual identity: the icons that carry meaning.
import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export const statusIcons = {
  danger: 'alert-circle-outline',
  warning: 'alert-outline',
  success: 'check-circle-outline',
} satisfies Record<string, IconName>;
