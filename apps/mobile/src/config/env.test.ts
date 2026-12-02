import { loadEnv, parseEnv } from './env';

const mockBuild = { isDevBuild: true };
jest.mock('./build', () => ({
  get isDevBuild() {
    return mockBuild.isDevBuild;
  },
}));

const parse = (apiUrl: string | undefined, allowHttp = true) => parseEnv({ apiUrl }, { allowHttp });

describe('parseEnv', () => {
  it('accepts an http URL in development and strips trailing slashes', () => {
    expect(parse('http://10.0.2.2:3000/')).toEqual({ ok: true, env: { apiUrl: 'http://10.0.2.2:3000' } });
  });

  it('accepts an https URL in any build', () => {
    expect(parse('https://api.example.com/v1', false)).toEqual({
      ok: true,
      env: { apiUrl: 'https://api.example.com/v1' },
    });
  });

  it('rejects http outside development', () => {
    expect(parse('http://api.example.com', false)).toEqual({
      ok: false,
      reason: 'EXPO_PUBLIC_API_URL must use https in this build',
    });
  });

  it.each([undefined, '', 'not a url', 'ftp://example.com'])('rejects %p', (value) => {
    expect(parse(value).ok).toBe(false);
  });

  it('trims whitespace around the value', () => {
    expect(parse('  https://api.example.com/\n', false)).toEqual({ ok: true, env: { apiUrl: 'https://api.example.com' } });
  });

  it('rejects credentials in the URL without echoing them', () => {
    const result = parse('https://user:secret@example.com');
    expect(result).toEqual({ ok: false, reason: 'EXPO_PUBLIC_API_URL must not contain credentials' });
  });
});

describe('loadEnv', () => {
  const original = process.env.EXPO_PUBLIC_API_URL;
  afterEach(() => {
    mockBuild.isDevBuild = true;
    if (original === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = original;
  });

  it('allows http in a development build', () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://10.0.2.2:3000';
    expect(loadEnv().ok).toBe(true);
  });

  it('rejects http in a release build', () => {
    mockBuild.isDevBuild = false;
    process.env.EXPO_PUBLIC_API_URL = 'http://10.0.2.2:3000';
    expect(loadEnv().ok).toBe(false);
  });
});
