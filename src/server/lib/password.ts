import crypto from "crypto";
import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 12;

/**
 * Hashes passwords with bcrypt (cost 12).
 */
export function hashPassword(plain: string): string {
  return bcrypt.hashSync(plain, BCRYPT_ROUNDS);
}

export function needsPasswordRehash(stored?: string | null): boolean {
  return Boolean(stored && !stored.startsWith("$2"));
}

/**
 * Verifies bcrypt hashes and maintains backward compatibility for existing scrypt (`salt:hex`) hashes.
 */
export function verifyPassword(plain: string, stored?: string | null): boolean {
  if (!plain || !stored) return false;
  if (stored.startsWith("$2")) {
    try {
      return bcrypt.compareSync(plain, stored);
    } catch {
      return false;
    }
  }
  if (!stored.includes(":")) return false;
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(plain, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}
