import { messages } from './index';

const entriesOf = (value: object, prefix = ''): [string, string][] =>
  Object.entries(value).flatMap(([key, child]): [string, string][] =>
    typeof child === 'object' && child !== null ? entriesOf(child, `${prefix}${key}.`) : [[`${prefix}${key}`, child]],
  );
const keysOf = (value: object) => entriesOf(value).map(([key]) => key);

describe('messages', () => {
  it('has the same keys in Spanish and English', () => {
    expect(keysOf(messages.en).sort()).toEqual(keysOf(messages.es).sort());
  });

  it('has no empty text', () => {
    const empty = [...entriesOf(messages.es), ...entriesOf(messages.en)].filter(([, text]) => !text.trim());
    expect(empty).toEqual([]);
  });
});
