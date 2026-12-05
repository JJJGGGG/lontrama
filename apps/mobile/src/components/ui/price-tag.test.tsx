import { render, screen } from '@testing-library/react-native';
import { prices } from '@/domain/price';
import { messages } from '@/i18n';
import { PriceTag } from './price-tag';

const t = messages.es.price;

describe('PriceTag', () => {
  it.each(prices)('writes the %s price and speaks it in words', async (price) => {
    await render(<PriceTag price={price} />);
    expect(screen.getByText(t[price].short)).toBeTruthy();
    expect(screen.getByLabelText(t[price].spoken)).toBeTruthy();
  });
});
