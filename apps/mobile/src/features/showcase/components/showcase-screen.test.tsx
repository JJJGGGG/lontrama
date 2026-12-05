import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import fs from 'node:fs';
import path from 'node:path';
import { PaperProvider } from 'react-native-paper';
import { messages } from '@/i18n';
import { sample } from '../sample-text';
import { ShowcaseScreen } from './showcase-screen';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

const uiFolder = path.join(__dirname, '../../../components/ui');
const pascalCase = (file: string) =>
  file.replace(/\.tsx$/, '').replace(/(^|-)([a-z])/g, (_match, _dash, letter: string) => letter.toUpperCase());
const components = fs
  .readdirSync(uiFolder)
  .filter((file) => file.endsWith('.tsx') && !file.endsWith('.test.tsx'))
  .map(pascalCase);

const showcase = () =>
  render(
    <PaperProvider>
      <ShowcaseScreen />
    </PaperProvider>,
  );

describe('ShowcaseScreen', () => {
  it('has a section for every shared component', async () => {
    await showcase();
    expect(components.length).toBeGreaterThan(10);
    expect(components.filter((name) => !screen.queryByTestId(`showcase-${name}`))).toEqual([]);
  });

  it('toggles the selectable controls', async () => {
    await showcase();
    const favorite = () => screen.getByRole('button', { name: sample.iconButton.standard });
    await fireEvent.press(favorite());
    expect(favorite()).toBeSelected();
    const culture = () => screen.getByRole('radio', { name: messages.es.category.culture });
    await fireEvent.press(culture());
    expect(culture()).toBeChecked();
  });

  it('opens and closes the dialog', async () => {
    await showcase();
    await fireEvent.press(screen.getByRole('button', { name: sample.dialog.open }));
    expect(screen.getByText(sample.dialog.message)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: sample.dialog.confirm }));
    // The modal leaves after its closing animation.
    await waitFor(() => expect(screen.queryByRole('button', { name: sample.dialog.confirm })).toBeNull());
  });
});
