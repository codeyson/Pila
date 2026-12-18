/**
 * Normalizes a Philippine mobile number to E.164 (+639XXXXXXXXX), or returns
 * null if it isn't one. Accepts 09XXXXXXXXX, 9XXXXXXXXX, 639XXXXXXXXX and
 * +639XXXXXXXXX, with spaces or dashes.
 */
export function normalizePhMobile(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "");
  const match = /^(?:\+?63|0)?(9\d{9})$/.exec(digits);
  return match ? `+63${match[1]}` : null;
}
