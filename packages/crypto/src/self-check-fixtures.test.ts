import { decrypt, fingerprint, groupKeyFromBytes, publicKeyFromBytes, ready } from './index';
import { selfCheckFixtures } from './self-check-fixtures';
import { bytes } from './test-helpers';

beforeAll(ready);

describe('self-check fixtures', () => {
  it('hold the fingerprint the Node backend computes', () => {
    const { publicKeyBytes, display, qr } = selfCheckFixtures.fingerprint;
    expect(fingerprint(publicKeyFromBytes(Uint8Array.from(publicKeyBytes)))).toEqual({ display, qr });
  });

  it('hold an envelope the Node backend decrypts to the plaintext', () => {
    const { groupKeyBytes, sealedBytes, plaintext } = selfCheckFixtures.envelope;
    const key = groupKeyFromBytes(Uint8Array.from(groupKeyBytes));
    expect(decrypt(key, Uint8Array.from(sealedBytes))).toEqual(bytes(plaintext));
  });
});
