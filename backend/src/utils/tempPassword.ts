import crypto from 'crypto';

// Excludes visually ambiguous characters (0/O, 1/l/I) so employees can type it easily.
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const DIGITS = '23456789';
const SYMBOLS = '@#$%!&*';
const ALL = UPPER + LOWER + DIGITS + SYMBOLS;

function pick(charset: string): string {
  return charset[crypto.randomInt(0, charset.length)];
}

/**
 * Generates a cryptographically secure random temporary password that always satisfies
 * the application's password policy (uppercase, lowercase, digit, symbol).
 */
export function generateTempPassword(length = 10): string {
  const safeLength = Math.max(length, 8);
  const chars: string[] = [pick(UPPER), pick(LOWER), pick(DIGITS), pick(SYMBOLS)];

  while (chars.length < safeLength) {
    chars.push(pick(ALL));
  }

  // Fisher-Yates shuffle using crypto.randomInt
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}
