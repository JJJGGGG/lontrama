import { useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** Speaks a state change on iOS; Android announces through accessibilityLiveRegion instead. */
export function useAnnouncement(message: string | undefined) {
  useEffect(() => {
    if (Platform.OS === 'ios' && message) AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
}
