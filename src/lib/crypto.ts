import { scryptSync, randomBytes, timingSafeEqual } from 'crypto';

/**
 * Hashes a plain text password using scryptSync from native Node.js crypto.
 * Returns a string formatted as "salt:hash".
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Verifies a plain text password against a stored "salt:hash" string.
 */
export function verifyPassword(password: string, combined: string): boolean {
  const parts = combined.split(':');
  if (parts.length !== 2) return false;
  const [salt, hash] = parts;
  const verifyHash = scryptSync(password, salt, 64);
  const originalHash = Buffer.from(hash, 'hex');
  return timingSafeEqual(verifyHash, originalHash);
}
