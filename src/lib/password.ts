import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const SALT_BYTES = 16;
const HASH_BYTES = 32;

export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_LENGTH = 128;

// Passwords are never stored. Each one is turned into a salted scrypt hash, so
// two people with the same password get different hashes and a leaked list
// cannot be read back.
export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_BYTES);
  const hash = scryptSync(password, salt, HASH_BYTES);
  return `scrypt$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltText, hashText, extra] = stored.split('$');
  if (scheme !== 'scrypt' || !saltText || !hashText || extra !== undefined)
    return false;
  const salt = Buffer.from(saltText, 'base64url');
  const expected = Buffer.from(hashText, 'base64url');
  // A stored hash that is not exactly the shape we write is never a match, so a
  // damaged entry can only ever fail closed.
  if (salt.length !== SALT_BYTES || expected.length !== HASH_BYTES) return false;
  return timingSafeEqual(scryptSync(password, salt, HASH_BYTES), expected);
}

// Why a password is not acceptable, or undefined when it is fine.
export function passwordProblem(password: string): string | undefined {
  if (password.length < MIN_PASSWORD_LENGTH)
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password.length > MAX_PASSWORD_LENGTH)
    return `Use at most ${MAX_PASSWORD_LENGTH} characters.`;
  if (/^(.)\1+$/.test(password)) return 'Do not repeat one character.';
  return undefined;
}
