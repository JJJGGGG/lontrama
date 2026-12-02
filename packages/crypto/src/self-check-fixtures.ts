// Test data for the device self-check: made-up keys with an obvious pattern, never real ones. The
// expected values were computed with the Node backend; self-check-fixtures.test.ts keeps them
// true. The app imports this file, so it is also inside release bundles, where nothing uses it.

export interface SelfCheckFixtures {
  fingerprint: { publicKeyBytes: readonly number[]; display: string; qr: string };
  envelope: { groupKeyBytes: readonly number[]; sealedBytes: readonly number[]; plaintext: string };
}

const countingFrom = (start: number) => Array.from({ length: 32 }, (_, i) => start + i);

export const selfCheckFixtures: SelfCheckFixtures = {
  fingerprint: {
    publicKeyBytes: countingFrom(32),
    display: '961d d3f2 4009 d7b3 98c6 5dec cb29 30db 9922 2356',
    qr: 'lh3T8kAJ17OYxl3syykw25kiI1bqj0aJlDqZiCb-EFo',
  },
  envelope: {
    groupKeyBytes: countingFrom(0),
    sealedBytes: [
      1, 82, 41, 118, 210, 226, 230, 239, 206, 192, 53, 136, 119, 92, 212, 39,
      71, 72, 244, 203, 9, 187, 121, 239, 120, 254, 132, 107, 253, 44, 105, 183,
      238, 70, 14, 253, 20, 254, 170, 119, 221, 38, 73, 61, 61, 195, 100, 84,
      136, 57, 197, 131, 213, 228, 64, 230, 207, 223, 87, 157, 162, 100, 104, 152,
    ],
    plaintext: 'lontrama fixed envelope',
  },
};
