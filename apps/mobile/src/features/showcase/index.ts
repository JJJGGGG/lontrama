// Dev-only feature: production code reaches it only through the variant seam. Never export
// anything else from here, or it ships in the release bundle.
export { ShowcaseEntry, ShowcaseScreen } from './variant-seam';
