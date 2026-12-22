/**
 * Offline Web Crypto helpers for BatchFee backups.
 * Uses SHA-256 checksums for integrity verification and PBKDF2-SHA256 + AES-256-GCM
 * for optional password-protected encrypted backups. Zero external dependencies.
 */

export interface EncryptedBlobPayload {
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  cipher: 'AES-256-GCM';
  saltBase64: string;
  ivBase64: string;
  ciphertextBase64: string;
}

export const PBKDF2_ITERATIONS = 120_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;

function getSubtle(): SubtleCrypto {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj || !cryptoObj.subtle) {
    throw new Error('Secure cryptography (Web Crypto API) is unavailable in this environment.');
  }
  return cryptoObj.subtle;
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

/** Computes lowercase hex SHA-256 digest of a UTF-8 string. */
export async function sha256Hex(text: string): Promise<string> {
  const subtle = getSubtle();
  const encoded = new TextEncoder().encode(text);
  const digest = await subtle.digest('SHA-256', toArrayBuffer(encoded));
  const arr = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < arr.length; i += 1) {
    hex += arr[i].toString(16).padStart(2, '0');
  }
  return hex;
}

async function deriveAesKey(
  password: string,
  salt: Uint8Array,
  iterations: number,
  usage: KeyUsage[]
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const baseKey = await subtle.importKey(
    'raw',
    toArrayBuffer(new TextEncoder().encode(password)),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(salt),
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    usage
  );
}

/** Encrypts UTF-8 plaintext with PBKDF2-SHA256 + AES-256-GCM. */
export async function encryptPayloadWithPassword(
  plaintext: string,
  password: string
): Promise<EncryptedBlobPayload> {
  if (!password || password.length < 4) {
    throw new Error('Password must be at least 4 characters.');
  }
  const subtle = getSubtle();
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await deriveAesKey(password, salt, PBKDF2_ITERATIONS, ['encrypt']);
  const encoded = new TextEncoder().encode(plaintext);
  const cipherBuffer = await subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    key,
    toArrayBuffer(encoded)
  );

  return {
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    cipher: 'AES-256-GCM',
    saltBase64: bytesToBase64(salt),
    ivBase64: bytesToBase64(iv),
    ciphertextBase64: bytesToBase64(new Uint8Array(cipherBuffer)),
  };
}

/** Decrypts an AES-256-GCM payload using the user's password. Throws on wrong password or tampered bytes. */
export async function decryptPayloadWithPassword(
  encrypted: EncryptedBlobPayload,
  password: string
): Promise<string> {
  if (
    !encrypted ||
    encrypted.kdf !== 'PBKDF2-SHA256' ||
    encrypted.cipher !== 'AES-256-GCM' ||
    !encrypted.saltBase64 ||
    !encrypted.ivBase64 ||
    !encrypted.ciphertextBase64
  ) {
    throw new Error('INVALID_ENCRYPTION_METADATA');
  }
  const iterations = Number(encrypted.iterations);
  if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > 2_000_000) {
    throw new Error('INVALID_ENCRYPTION_METADATA');
  }

  const subtle = getSubtle();
  const salt = base64ToBytes(encrypted.saltBase64);
  const iv = base64ToBytes(encrypted.ivBase64);
  const ciphertext = base64ToBytes(encrypted.ciphertextBase64);
  const key = await deriveAesKey(password, salt, iterations, ['decrypt']);

  try {
    const plainBuffer = await subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv) },
      key,
      toArrayBuffer(ciphertext)
    );
    return new TextDecoder().decode(plainBuffer);
  } catch {
    throw new Error('WRONG_PASSWORD_OR_CORRUPTED');
  }
}

export function utf8ByteLength(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  return text.length;
}
