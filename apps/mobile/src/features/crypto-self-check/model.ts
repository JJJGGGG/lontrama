export type SelfCheckResult = { ok: true } | { ok: false; errorClass: string };

/** An error's class name, kept to plain letters so no message or data can ride along with it. */
export function errorClassOf(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  return /^[A-Za-z]{1,40}$/.test(name) ? name : 'UnknownError';
}

export type SelfCheckView = 'running' | 'ok' | 'failed';

/** What the screen shows for a result that may not have arrived yet. */
export function viewOf(result: SelfCheckResult | undefined): SelfCheckView {
  if (!result) return 'running';
  return result.ok ? 'ok' : 'failed';
}
