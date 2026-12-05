import { render, screen } from '@testing-library/react-native';
import { Loading } from './loading';

describe('Loading', () => {
  it('is a busy progress indicator with a visible and spoken label', async () => {
    await render(<Loading label="Cargando ideas" />);
    expect(screen.getByRole('progressbar', { name: 'Cargando ideas' })).toBeBusy();
    expect(screen.getByText('Cargando ideas')).toBeTruthy();
  });
});
