// Twin tests: every case runs the Node backend and the device backend side by side.
import { loadSodium as loadNode } from './sodium';
import { loadSodium as loadNative } from './sodium.native';
import type { SodiumBackend } from './sodium-types';

jest.mock('react-native-libsodium', () => ({
  __esModule: true,
  default: jest.requireActual('./test-native-fake').nativeFake,
}));

let node: SodiumBackend;
let native: SodiumBackend;
beforeAll(async () => {
  node = await loadNode();
  native = await loadNative();
});

const bytes = (length: number, start = 1) => Uint8Array.from({ length }, (_, i) => (start + i) % 256);

describe('memzero twins', () => {
  it.each([0, 1, 24, 32, 1000, 70_000])('both zero all of a %i-byte buffer', (length) => {
    const a = bytes(length);
    const b = bytes(length);
    node.memzero(a);
    native.memzero(b);
    expect(b).toEqual(a);
    expect(b).toEqual(new Uint8Array(length));
  });

  it.each([
    [0, 8],
    [8, 24],
    [24, 32],
    [5, 5],
  ])('both zero only the window %i..%i of a shared buffer', (from, to) => {
    const a = bytes(32);
    const b = bytes(32);
    node.memzero(a.subarray(from, to));
    native.memzero(b.subarray(from, to));
    expect(b).toEqual(a);
    expect(b).toEqual(bytes(32).fill(0, from, to));
  });
});

const key = bytes(32, 7);
const nonce = bytes(24, 90);
const message = bytes(100, 3);

const seal = (sodium: SodiumBackend, tag: Uint8Array | null) =>
  sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(message, tag, null, nonce, key);
const open = (sodium: SodiumBackend, ciphertext: Uint8Array, tag: Uint8Array | null) =>
  sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(null, ciphertext, tag, nonce, key);

describe('encryption twins', () => {
  const tags = [null, new Uint8Array(0), new Uint8Array([1]), new Uint8Array([0, 65, 127])];

  it.each(tags)('produce the same ciphertext and open each other, additional data %p', (tag) => {
    expect(seal(native, tag)).toEqual(seal(node, tag));
    expect(open(native, seal(node, tag), tag)).toEqual(message);
    expect(open(node, seal(native, tag), tag)).toEqual(message);
  });

  it('both reject wrong additional data and tampered ciphertext', () => {
    const sealed = seal(node, new Uint8Array([1]));
    const tampered = sealed.map((byte, i) => (i === 0 ? byte ^ 1 : byte));
    for (const sodium of [node, native]) {
      expect(() => open(sodium, sealed, new Uint8Array([2]))).toThrow();
      expect(() => open(sodium, tampered, new Uint8Array([1]))).toThrow();
    }
  });

  it('differ on purpose for non-ASCII additional data: the device backend refuses it', () => {
    const tag = new Uint8Array([200]);
    expect(() => seal(node, tag)).not.toThrow();
    expect(() => seal(native, tag)).toThrow('ASCII');
  });
});

describe('twins of the other calls', () => {
  it('make random bytes of the requested length', () => {
    expect(native.randombytes_buf(32)).toHaveLength(node.randombytes_buf(32).length);
  });

  it('hash the same without a key', () => {
    expect(native.crypto_generichash(32, message, null)).toEqual(node.crypto_generichash(32, message, null));
  });

  it('open each other’s sealed boxes', () => {
    const pair = native.crypto_box_keypair();
    const fromNode = node.crypto_box_seal(key, pair.publicKey);
    const fromNative = native.crypto_box_seal(key, pair.publicKey);
    expect(native.crypto_box_seal_open(fromNode, pair.publicKey, pair.privateKey)).toEqual(key);
    expect(node.crypto_box_seal_open(fromNative, pair.publicKey, pair.privateKey)).toEqual(key);
  });
});
