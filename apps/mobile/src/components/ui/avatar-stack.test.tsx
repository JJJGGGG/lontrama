import { render, screen } from '@testing-library/react-native';
import { AvatarStack, MAX_AVATARS } from './avatar-stack';

const people = ['Ana', 'Beto', 'Caro', 'Dani', 'Eli', 'Fran', 'Gabi'];
const avatarCount = () => (screen.toJSON() as unknown as { children: unknown[] }).children.length;

describe('AvatarStack', () => {
  it('shows at most five avatars plus the number of the rest', async () => {
    await render(<AvatarStack names={people} label="Participan" />);
    expect(screen.getByText('+2', { includeHiddenElements: true })).toBeTruthy();
    expect(avatarCount()).toBe(MAX_AVATARS + 1);
  });

  it('lists every name, hidden ones included, in its spoken label', async () => {
    await render(<AvatarStack names={people} label="Participan" />);
    expect(screen.getByRole('image', { name: `Participan: ${people.join(', ')}` })).toBeTruthy();
  });

  it('shows no counter when everyone fits', async () => {
    await render(<AvatarStack names={people.slice(0, MAX_AVATARS)} label="Participan" />);
    expect(screen.queryByText(/^\+/)).toBeNull();
    expect(avatarCount()).toBe(MAX_AVATARS);
  });

  it('shows nothing without people', async () => {
    await render(<AvatarStack names={[]} label="Participan" />);
    expect(screen.toJSON()).toBeNull();
  });
});
