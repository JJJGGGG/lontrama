import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { EmptyState } from './empty-state';

describe('EmptyState', () => {
  it('shows the title as a header, with its description', async () => {
    await render(<EmptyState icon="heart-outline" title="Sin ideas" description="Guarda la primera" />);
    expect(screen.getByRole('header', { name: 'Sin ideas' })).toBeTruthy();
    expect(screen.getByText('Guarda la primera')).toBeTruthy();
  });

  it('shows its action', async () => {
    await render(<EmptyState icon="heart-outline" title="Sin ideas" action={<Text>Crear</Text>} />);
    expect(screen.getByText('Crear')).toBeTruthy();
  });

  it('works without a description', async () => {
    await render(<EmptyState icon="heart-outline" title="Sin ideas" />);
    expect(screen.getByText('Sin ideas')).toBeTruthy();
  });
});
