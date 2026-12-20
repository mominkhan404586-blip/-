import type { AppLockMethod, SecuritySettings } from '../types';

export const DEFAULT_SECURITY_SETTINGS: SecuritySettings = {
  appLockEnabled: false,
  appLockMethods: [],
  autoLockMinutes: 5,
  transactionPinEnabled: false,
  txFailedAttempts: 0,
  txLockedUntilMs: 0,
};

export const TX_PIN_MAX_ATTEMPTS = 5;
export const TX_PIN_LOCKOUT_MS = 2 * 60 * 1000; // 2 minutes temporary lockout

/**
 * Compact pure-JS SHA-256 fallback so hashing works even in HTTP/older Android WebViews
 * where crypto.subtle may be unavailable. Never stores secrets in plaintext.
 */
function sha256Pure(ascii: string): string {
  function rightRotate(value: number, amount: number): number {
    return (value >>> amount) | (value << (32 - amount));
  }
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  const words: number[] = [];
  const asciiBitLength = ascii.length * 8;
  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;
  const isComposite: Record<number, number> = {};

  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  let padded = ascii + '\x80';
  while ((padded.length % 64) - 56) padded += '\x00';
  for (let i = 0; i < padded.length; i++) {
    const j = padded.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }
    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  let result = '';
  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

function generateSalt(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(12);
      crypto.getRandomValues(bytes);
      return Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fallback below
  }
  return `${Date.now().toString(16)}${Math.floor(Math.random() * 1e9).toString(16)}`;
}

function toUtf8BytesString(input: string): string {
  // Ensures non-ASCII characters (like Bengali passwords) hash deterministically
  return unescape(encodeURIComponent(input));
}

export async function sha256Hex(input: string): Promise<string> {
  try {
    if (
      typeof crypto !== 'undefined' &&
      crypto.subtle &&
      typeof TextEncoder !== 'undefined'
    ) {
      const buf = new TextEncoder().encode(input);
      const digest = await crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fallback to pure JS SHA-256
  }
  return sha256Pure(toUtf8BytesString(input));
}

/** Synchronous salted hash (safe for tests & immediate state transitions) */
export function hashSecretSync(secret: string, salt = generateSalt()): string {
  const digest = sha256Pure(toUtf8BytesString(`${salt}::${secret.trim()}`));
  return `${salt}:${digest}`;
}

export async function hashSecret(secret: string): Promise<string> {
  const salt = generateSalt();
  const digest = await sha256Hex(`${salt}::${secret.trim()}`);
  return `${salt}:${digest}`;
}

export async function verifySecret(secret: string, stored?: string): Promise<boolean> {
  if (!stored || !stored.includes(':')) return false;
  const [salt, expected] = stored.split(':');
  if (!salt || !expected) return false;
  const candidate = secret.trim();
  const asyncDigest = await sha256Hex(`${salt}::${candidate}`);
  if (asyncDigest === expected) return true;
  // Check sync pure-JS fallback hash in case secret was stored in pure-JS mode
  const syncDigest = sha256Pure(toUtf8BytesString(`${salt}::${candidate}`));
  return syncDigest === expected;
}

export function verifySecretSync(secret: string, stored?: string): boolean {
  if (!stored || !stored.includes(':')) return false;
  const [salt, expected] = stored.split(':');
  if (!salt || !expected) return false;
  return sha256Pure(toUtf8BytesString(`${salt}::${secret.trim()}`)) === expected;
}

export function isTransactionPinLocked(
  security?: SecuritySettings,
  nowMs = Date.now()
): { locked: boolean; remainingSeconds: number } {
  const until = security?.txLockedUntilMs || 0;
  if (until > nowMs) {
    return { locked: true, remainingSeconds: Math.ceil((until - nowMs) / 1000) };
  }
  return { locked: false, remainingSeconds: 0 };
}

export function registerFailedTxPinAttempt(
  security: SecuritySettings,
  nowMs = Date.now()
): SecuritySettings {
  const nextAttempts = (security.txFailedAttempts || 0) + 1;
  if (nextAttempts >= TX_PIN_MAX_ATTEMPTS) {
    return {
      ...security,
      txFailedAttempts: nextAttempts,
      txLockedUntilMs: nowMs + TX_PIN_LOCKOUT_MS,
    };
  }
  return {
    ...security,
    txFailedAttempts: nextAttempts,
  };
}

export function clearTxPinFailures(security: SecuritySettings): SecuritySettings {
  return {
    ...security,
    txFailedAttempts: 0,
    txLockedUntilMs: 0,
  };
}

export function getEnabledAppLockMethods(security?: SecuritySettings): AppLockMethod[] {
  if (!security?.appLockEnabled) return [];
  const methods: AppLockMethod[] = [];
  if (security.appLockMethods.includes('biometric') && security.biometricEnabled) {
    methods.push('biometric');
  }
  if (security.appLockMethods.includes('pin') && security.pinHash) {
    methods.push('pin');
  }
  if (security.appLockMethods.includes('pattern') && security.patternHash) {
    methods.push('pattern');
  }
  if (security.appLockMethods.includes('password') && security.passwordHash) {
    methods.push('password');
  }
  return methods;
}

/**
 * Checks whether the current browser/device supports platform biometric auth
 * (Fingerprint / Face Unlock via WebAuthn). Returns false safely when unsupported.
 */
export async function checkBiometricSupport(): Promise<boolean> {
  try {
    if (
      typeof window === 'undefined' ||
      typeof PublicKeyCredential === 'undefined' ||
      typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function'
    ) {
      return false;
    }
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export function generateUniqueTransactionId(dateISO: string): string {
  const compactDate = (dateISO || '').replace(/-/g, '').slice(0, 8) || '20260101';
  const rand = Math.floor(100000 + Math.random() * 900000);
  const timePart = Date.now().toString(36).slice(-3).toUpperCase();
  return `BF-${compactDate}-${rand}${timePart}`;
}

export function generateIdempotencyKey(): string {
  return `idem-${Date.now()}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

/** Attempts local WebAuthn biometric registration */
export async function registerBiometricCredential(userName: string): Promise<string | null> {
  try {
    const supported = await checkBiometricSupport();
    if (!supported || !navigator.credentials?.create) return null;
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);
    const userId = new Uint8Array(16);
    crypto.getRandomValues(userId);
    const cred = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: 'BatchFee' },
        user: {
          id: userId,
          name: userName || 'teacher',
          displayName: userName || 'BatchFee Teacher',
        },
        pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
        },
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;
    if (!cred?.rawId) return null;
    return btoa(String.fromCharCode(...new Uint8Array(cred.rawId)));
  } catch {
    return null;
  }
}

/** Attempts local WebAuthn biometric verification */
export async function verifyBiometricCredential(credentialId: string): Promise<boolean> {
  try {
    const supported = await checkBiometricSupport();
    if (!supported || !navigator.credentials?.get) return false;
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);
    const rawId = Uint8Array.from(atob(credentialId), (c) => c.charCodeAt(0));
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [{ id: rawId, type: 'public-key' }],
        userVerification: 'required',
        timeout: 60000,
      },
    });
    return Boolean(assertion);
  } catch {
    return false;
  }
}
