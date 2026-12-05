import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking, Text } from 'react-native';
import { messages } from '@/i18n';
import { WallCard, type WallCardProps } from './wall-card';

const t = messages.es;
const idea: WallCardProps = { variant: 'idea', title: 'Picnic', category: 'outdoors', author: { name: 'Ana' } };
const plan: WallCardProps = {
  ...idea,
  variant: 'plan',
  when: 'Sábado 18:00',
  where: 'Parque',
  participants: [{ name: 'Ana' }, { name: 'Beto' }],
};

describe('WallCard', () => {
  it('shows an idea with its category and author, without plan details', async () => {
    await render(<WallCard {...idea} />);
    for (const text of [t.wallCard.idea, 'Picnic', t.category.outdoors, 'Ana']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.queryByLabelText(new RegExp(t.wallCard.participants))).toBeNull();
    expect(screen.queryByText(t.price.free.short)).toBeNull();
  });

  it('shows the optional price tag, description and footer', async () => {
    await render(<WallCard {...idea} price="free" description="Con manta" footer={<Text>pie</Text>} />);
    for (const text of [t.price.free.short, 'Con manta', 'pie']) expect(screen.getByText(text)).toBeTruthy();
  });

  it('adds date, place and participants to a plan', async () => {
    await render(<WallCard {...plan} />);
    expect(screen.getByText(t.wallCard.plan)).toBeTruthy();
    expect(screen.getByLabelText(`${t.wallCard.when}: Sábado 18:00`)).toBeTruthy();
    expect(screen.getByLabelText(`${t.wallCard.where}: Parque`)).toBeTruthy();
    expect(screen.getByLabelText(`${t.wallCard.participants}: Ana, Beto`)).toBeTruthy();
  });

  it('never turns user text into links or detected data', async () => {
    const openURL = jest.spyOn(Linking, 'openURL');
    const userTexts = {
      title: 'https://example.com',
      description: 'Escribe a ana@example.com o llama al +56 9 1234 5678',
      when: 'mañana 18:00',
      where: 'Av. Providencia 1234, www.example.com',
      author: 'example.com/ana',
    };
    await render(
      <WallCard
        {...plan}
        title={userTexts.title}
        description={userTexts.description}
        when={userTexts.when}
        where={userTexts.where}
        author={{ name: userTexts.author }}
      />,
    );
    for (const text of Object.values(userTexts)) {
      const node = screen.getByText(text);
      expect(node.props.dataDetectorType).toBe('none');
      expect(node.props.onPress).toBeUndefined();
      await fireEvent.press(node);
    }
    expect(screen.queryByRole('link')).toBeNull();
    expect(openURL).not.toHaveBeenCalled();
  });
});
