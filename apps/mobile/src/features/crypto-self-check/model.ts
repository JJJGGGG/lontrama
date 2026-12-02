export type CheckName = 'ready' | 'random-keys' | 'round-trip' | 'wrap' | 'fingerprint' | 'fixed-envelope';

export type SelfCheckResult = { ok: true } | { ok: false; check: CheckName; errorClass: string };

/** An error's class name, kept to plain letters so no message or data can ride along with it. */
export function errorClassOf(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  return /^[A-Za-z]{1,40}$/.test(name) ? name : 'UnknownError';
}

/** Not constant-time: only for the self-check's own throwaway and test values. */
export function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

export function isAllZeros(bytes: Uint8Array): boolean {
  return bytes.every((byte) => byte === 0);
}

export type SelfCheckView = 'running' | 'ok' | 'failed';

/** What the screen shows for a result that may not have arrived yet. */
export function viewOf(result: SelfCheckResult | undefined): SelfCheckView {
  if (!result) return 'running';
  return result.ok ? 'ok' : 'failed';
}
