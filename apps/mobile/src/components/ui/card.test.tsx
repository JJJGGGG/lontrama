import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text, View } from 'react-native';
import { elevationFor, radius, space } from '@/theme';
import { colorSchemes } from '@/theme/colors';
import { Card, Divider } from './card';

const color = colorSchemes.light;
const rootStyle = () => StyleSheet.flatten((screen.toJSON() as unknown as { props: { style: object } }).props.style);

describe('Card', () => {
  it('renders its children on the default surface', async () => {
    await render(
      <Card>
        <Text>contenido</Text>
      </Card>,
    );
    expect(screen.getByText('contenido')).toBeTruthy();
    expect(rootStyle()).toMatchObject({ backgroundColor: color.surface.default, borderRadius: radius.md });
  });

  it('casts a deeper shadow when raised', async () => {
    await render(
      <Card variant="raised">
        <View />
      </Card>,
    );
    expect(rootStyle()).toMatchObject(elevationFor(color.shadow)[2]);
  });

  it('takes the larger radius when asked', async () => {
    await render(
      <Card radiusSize="lg">
        <View />
      </Card>,
    );
    expect(rootStyle()).toMatchObject({ borderRadius: radius.lg });
  });
});

describe('Divider', () => {
  it('indents when inset', async () => {
    await render(<Divider inset />);
    expect(rootStyle()).toMatchObject({ marginLeft: space[4] });
  });

  it('draws a line in the subtle border color', async () => {
    await render(<Divider />);
    expect(rootStyle()).toMatchObject({ backgroundColor: color.border.subtle });
  });
});
