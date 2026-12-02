# Crypto

`packages/crypto` is the only code that does cryptography. It wraps libsodium behind a small typed API: `libsodium-wrappers-sumo` on Node and in tests (`src/sodium.ts`), `react-native-libsodium` in the app (`src/sodium.native.ts`, picked by Metro). Call `await ready()` once before anything else.

## Envelope

An encrypted message is `encrypt(groupKey, bytes)`:

```
[ version: 1 byte = 0x01 ][ nonce: 24 bytes, random ][ ciphertext + Poly1305 tag (16 bytes) ]
```

- Cipher: XChaCha20-Poly1305 (IETF construction).
- The version byte is the additional data, so changing it makes decryption fail.
- `decrypt` rejects an unknown version before decrypting. Wrong key and tampered data fail the same tag check, so both throw `DecryptionError`.

## Wrapped group key

`wrapGroupKey(groupKey, recipientPublicKey)` produces:

```
[ version: 1 byte = 0x01 ][ sealed box: 48 bytes overhead + 32-byte key ]
```

A sealed box has no additional-data slot, so this version byte is not authenticated. Changing it only makes unwrapping fail or be rejected.

**Warning: sealed boxes are anonymous.** The recipient can't tell who wrapped the key; anyone who has the public key can produce a valid wrapped key. Authenticating the sender (for example, signing the wrapped key with the sender's identity key) is later work in the Encryption epic and is not built.

## Key fingerprint

`fingerprint(publicKey)`: BLAKE2b-256 over `"lontrama/fingerprint/v1"` followed by the raw 32-byte public key. `display` is the first 20 bytes as 10 groups of 4 hex digits; `qr` is the full 32 bytes as base64url without padding. These formats were chosen by the user's approval of the crypto plan.

## Planned model

From `.claude/rules/project-decisions.md`; the API above only provides the primitives.

- The group key is wrapped per member and rotated when a member leaves.
- Recovery: another member re-shares the group key after confirming the new device (QR preferred). An optional recovery code ("Back up your groups") covers the case where every member loses their devices.
- Key backup with passkey PRF is to be researched; Expo support is unknown.

## `sodium_init()` is not called on a device

libsodium's documentation requires `sodium_init()` before any other call. `react-native-libsodium` 1.7.0 never makes it, and its `ready` resolves without doing anything. It is not patched for now (the user's decision).

What Claude checked on 2026-12-02:

- A text search of the package's sources and compiled JavaScript found no `sodium_init`, and the Android and iOS install code goes straight to defining the functions.
- The wrapper library in a local Android debug build has no `sodium_init` symbol.
- In the prebuilt static libraries for Android and for iOS devices and simulators, no object other than the one defining it refers to it. The other Apple platforms were not checked.
- In the prebuilt Android shared libraries for x86_64, arm64 and armv7, `randombytes_buf` initializes the random generator itself on first use (disassembly). The 32-bit x86 and iOS binaries were not disassembled.

Why the practical risk is judged low:

- Random bytes don't depend on the missing call, as far as the disassembly shows.
- The library's functions run synchronously on the app's single JavaScript thread, so the one-time setup that `sodium_init()` would make thread-safe isn't raced by our calls.

What is still skipped: CPU feature detection (which picks optimized implementations) and the setup of libsodium's guarded allocator. Claude's understanding is that the calls used here work without them; beyond that, only the device self-check exercises them.

Re-check before a release with real users, together with verifying the prebuilt binary (`.claude/rules/security.md`). The reasoning no longer holds if libsodium is called from another thread, such as a worklet or a second JavaScript runtime.

## Errors and secrets

Errors are fixed strings and never include key material. Functions never zero a buffer the caller owns; call `wipe(buffer)` on your own keys. Internally, `unwrapGroupKey` zeroes the opened buffer if its length is wrong.

## On a device

`react-native-libsodium` differs from the Node library, and `sodium.native.ts` adapts it:

- It has no `memzero`, so on a device `wipe` is a JavaScript `fill(0)`: copies made by the native library or the JavaScript engine are not zeroed.
- Its encryption takes additional data only as a string, so the device backend accepts only ASCII additional data. The version byte is ASCII.

`sodium.native.test.ts` runs the Node and device backends side by side, against a fake of the library (`test-native-fake.ts`).

On a device, the app's development self-check checks that two new group keys differ and aren't all zeros, and compares against values computed in Node, exported as `@lontrama/crypto/self-check-fixtures` (test keys only).
