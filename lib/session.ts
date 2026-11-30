import { createHmac, timingSafeEqual } from 'node:crypto';

function sign(email: string, passwordHash: string): string {
  return createHmac('sha256', passwordHash).update(email).digest('hex');
}

export function createSessionToken(email: string, passwordHash: string): string {
  return `${email}.${sign(email, passwordHash)}`;
}

export function isValidSessionToken(token: string, passwordHash: string): boolean {
  const separator = token.lastIndexOf('.');
  if (separator <= 0) return false;
  const email = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  if (!/^[0-9a-f]{64}$/i.test(signature)) return false;
  const expected = Buffer.from(sign(email, passwordHash), 'hex');
  const actual = Buffer.from(signature, 'hex');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function getSessionEmail(token: string): string | null {
  const separator = token.lastIndexOf('.');
  if (separator <= 0) return null;
  const email = token.slice(0, separator);
  return email.includes('@') ? email : null;
}
