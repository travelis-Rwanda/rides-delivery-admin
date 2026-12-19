import { createHmac, timingSafeEqual } from 'node:crypto';

import type { Admin } from './types';

// What the cookie holds. The role is deliberately not in it: it is looked up on
// every request, so changing it or switching an account off works at once.
export type SessionUser = Pick<Admin, 'id' | 'email' | 'name'>;

// A small signed cookie for the preview sign-in. It carries the admin's name
// and an expiry, and is signed so it cannot be edited. The real backend's
// sign-in replaces this.
export { SESSION_COOKIE } from './constants';
export const SESSION_HOURS = 8;

type Payload = SessionUser & { exp: number }; // exp in milliseconds

const encode = (value: string) => Buffer.from(value).toString('base64url');
const sign = (body: string, secret: string) =>
  createHmac('sha256', secret).update(body).digest('base64url');

export function createSessionToken(
  admin: SessionUser,
  secret: string,
  nowMs: number,
): string {
  const payload: Payload = {
    id: admin.id,
    email: admin.email,
    name: admin.name,
    exp: nowMs + SESSION_HOURS * 3_600_000,
  };
  const body = encode(JSON.stringify(payload));
  return `${body}.${sign(body, secret)}`;
}

// Returns the admin when the token is genuine and has not expired.
export function readSessionToken(
  token: string | undefined,
  secret: string,
  nowMs: number,
): SessionUser | undefined {
  if (!token) return undefined;
  const [body, signature, extra] = token.split('.');
  if (!body || !signature || extra !== undefined) return undefined;

  const expected = Buffer.from(sign(body, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given))
    return undefined;

  try {
    const payload = JSON.parse(
      Buffer.from(body, 'base64url').toString(),
    ) as Partial<Payload>;
    if (
      typeof payload.id !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.name !== 'string' ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowMs
    )
      return undefined;
    return { id: payload.id, email: payload.email, name: payload.name };
  } catch {
    return undefined;
  }
}
