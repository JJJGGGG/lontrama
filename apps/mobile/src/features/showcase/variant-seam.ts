import type { ComponentType } from 'react';

// Build variant seam (docs/build-variants.md): this is the production version, which renders
// nothing. The development variant swaps this file, so keep it free of value imports.
export const ShowcaseEntry: ComponentType = () => null;
export const ShowcaseScreen: ComponentType = () => null;
