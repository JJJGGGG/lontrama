import { renderHook } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';
import { useAnnouncement } from './use-announcement';

describe('useAnnouncement', () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  beforeEach(() => announce.mockClear());

  it('announces a message and each change of it', async () => {
    const { rerender } = await renderHook((message: string) => useAnnouncement(message), { initialProps: 'uno' });
    await rerender('dos');
    expect(announce.mock.calls).toEqual([['uno'], ['dos']]);
  });

  it('leaves Android to its live regions', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android');
    await renderHook(() => useAnnouncement('uno'));
    expect(announce).not.toHaveBeenCalled();
    platform.restore();
  });

  it('stays quiet without a message', async () => {
    await renderHook(() => useAnnouncement(undefined));
    expect(announce).not.toHaveBeenCalled();
  });
});
