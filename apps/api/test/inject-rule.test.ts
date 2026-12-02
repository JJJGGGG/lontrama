import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

// Lints a snippet with the real config, so a silent selector mismatch can't pass unnoticed.
async function injectMessages(code: string): Promise<string[]> {
  const eslint = new ESLint({ cwd: process.cwd() });
  const [result] = await eslint.lintText(code, { filePath: 'src/modules/demo/demo.service.ts' });
  return (result?.messages ?? []).filter((m) => m.message.includes('@Inject')).map((m) => m.message);
}

describe('@Inject lint rule', () => {
  it.each([
    ['a parameter property without @Inject', '@Injectable()\nclass A { constructor(private readonly x: string) {} }'],
    ['a plain parameter without @Inject', '@Injectable()\nclass A { constructor(x: string) {} }'],
    ['the second parameter without @Inject', '@Injectable()\nclass A { constructor(@Inject(T) readonly x: string, readonly y: number) {} }'],
  ])('flags %s', async (_name, code) => {
    expect(await injectMessages(code)).toHaveLength(1);
  });

  it.each([
    ['every parameter has @Inject', '@Injectable()\nclass A { constructor(@Inject(T) private readonly x: string, @Inject(U) y: number) {} }'],
    ['the class has no decorator', 'class A { constructor(readonly x: string) {} }'],
    ['the class has no constructor', '@Injectable()\nclass A {}'],
  ])('allows it when %s', async (_name, code) => {
    expect(await injectMessages(code)).toEqual([]);
  });
});
