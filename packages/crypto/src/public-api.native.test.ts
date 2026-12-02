// The package's public functions running on the device backend, as the app uses them.
import { decrypt, encrypt, generateGroupKey, generateUserKeyPair, ready, unwrapGroupKey, wipe, wrapGroupKey } from './index';
import { nativeFake } from './test-native-fake';

jest.mock('react-native-libsodium', () => ({
  __esModule: true,
  default: jest.requireActual('./test-native-fake').nativeFake,
}));
jest.mock('./sodium', () => jest.requireActual('./sodium.native'));

beforeAll(ready);

describe('public API on the device backend', () => {
  it('really runs on the device backend', () => {
    const spy = jest.spyOn(nativeFake, 'randombytes_buf');
    generateGroupKey();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('encrypts, decrypts and wipes a group key', () => {
    const key = generateGroupKey();
    const text = new Uint8Array([1, 2, 3]);
    expect(decrypt(key, encrypt(key, text))).toEqual(text);
    wipe(key);
    expect(key).toEqual(new Uint8Array(32));
  });

  it('wraps and unwraps a group key', () => {
    const recipient = generateUserKeyPair();
    const key = generateGroupKey();
    expect(unwrapGroupKey(wrapGroupKey(key, recipient.publicKey), recipient)).toEqual(key);
  });
});
