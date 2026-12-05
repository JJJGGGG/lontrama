import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { avatarSize } from '@/theme';
import { Avatar } from './avatar';

const rootStyle = () => StyleSheet.flatten((screen.toJSON() as unknown as { props: { style: object } }).props.style);

describe('Avatar', () => {
  it('speaks the name when given one', async () => {
    await render(<Avatar name="Ana" />);
    expect(screen.getByRole('image', { name: 'Ana' })).toBeTruthy();
  });

  it('is decoration without a name', async () => {
    await render(<Avatar />);
    expect(screen.queryByRole('image')).toBeNull();
  });

  it.each(['sm', 'md', 'lg'] as const)('takes its %s size from the tokens', async (size) => {
    await render(<Avatar size={size} />);
    expect(rootStyle()).toMatchObject({ width: avatarSize[size], height: avatarSize[size] });
  });
});
