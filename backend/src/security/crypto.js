import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(crypto.scrypt);

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const SALT_BYTES = 16;

// Precomputed dummy scrypt hash used to equalize login timing when an email does not exist.
const DUMMY_HASH =
  'scrypt$N=16384,r=8,p=1$00000000000000000000000000000000$' + '0'.repeat(128);

export async function hashPassword(plainPassword) {
  if (typeof plainPassword !== 'string' || plainPassword.length === 0) {
    throw new Error('Password must be a non-empty string.');
  }
  const salt = crypto.randomBytes(SALT_BYTES).toString('hex');
  const derived = await scryptAsync(plainPassword, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `scrypt$N=${SCRYPT_N},r=${SCRYPT_R},p=${SCRYPT_P}$${salt}$${Buffer.from(derived).toString('hex')}`;
}

export async function verifyPassword(plainPassword, storedHash) {
  if (
    typeof plainPassword !== 'string' ||
    typeof storedHash !== 'string' ||
    !storedHash.startsWith('scrypt$')
  ) {
    await verifyDummyPassword();
    return false;
  }

  const parts = storedHash.split('$');
  if (parts.length !== 4) {
    await verifyDummyPassword();
    return false;
  }

  const [, paramPart, salt, expectedHex] = parts;
  const paramMap = Object.fromEntries(
    paramPart.split(',').map((pair) => {
      const [k, v] = pair.split('=');
      return [k, Number.parseInt(v, 10)];
    })
  );

  const N = paramMap.N || SCRYPT_N;
  const r = paramMap.r || SCRYPT_R;
  const p = paramMap.p || SCRYPT_P;

  if (!salt || !expectedHex) {
    await verifyDummyPassword();
    return false;
  }

  const expectedBuffer = Buffer.from(expectedHex, 'hex');
  const derived = await scryptAsync(plainPassword, salt, expectedBuffer.length, { N, r, p });
  const actualBuffer = Buffer.from(derived);

  if (actualBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

export async function verifyDummyPassword() {
  const [, , salt, expectedHex] = DUMMY_HASH.split('$');
  const expectedBuffer = Buffer.from(expectedHex, 'hex');
  await scryptAsync('timing-mitigation-dummy', salt, expectedBuffer.length, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return false;
}

export function generateOpaqueToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function hashSessionToken(token, secret) {
  return crypto.createHmac('sha256', secret).update(String(token)).digest('hex');
}

export function safeEqualStrings(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
