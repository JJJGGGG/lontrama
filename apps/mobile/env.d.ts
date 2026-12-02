export {};

// Types for vars read from the root `.env` (see metro.config.js). EXPO_PUBLIC_* vars are inlined
// into the app bundle, so never put a real secret behind that prefix.
declare global {
  /** Set by Metro: true in development builds, false in release bundles. */
  var __DEV__: boolean;

  namespace NodeJS {
    interface ProcessEnv {
      /** Base URL of the API. */
      EXPO_PUBLIC_API_URL?: string;
    }
  }
}
