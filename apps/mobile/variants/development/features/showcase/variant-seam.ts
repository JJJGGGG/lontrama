import { ShowcaseEntry as DevShowcaseEntry } from '@/features/showcase/components/showcase-entry';
import { ShowcaseScreen as DevShowcaseScreen } from '@/features/showcase/components/showcase-screen';
import type * as Real from '@/features/showcase/variant-seam';

export const ShowcaseEntry: typeof Real.ShowcaseEntry = DevShowcaseEntry;
export const ShowcaseScreen: typeof Real.ShowcaseScreen = DevShowcaseScreen;
