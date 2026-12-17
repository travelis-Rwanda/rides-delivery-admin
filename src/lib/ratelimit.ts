// Stops someone guessing passwords. Five wrong tries for one email lock that
// email for 15 minutes. Pure functions: the caller keeps the state.
export const MAX_ATTEMPTS = 5;
export const WINDOW_MS = 15 * 60_000;
export const LOCK_MS = 15 * 60_000;

export type Attempts = Record<string, { count: number; first: number; lockedUntil?: number }>;

export const keyFor = (email: string) => email.trim().toLowerCase().slice(0, 200);

// Milliseconds left on a lock, or 0 when sign-in is allowed.
export function lockedFor(attempts: Attempts, key: string, nowMs: number) {
  const until = attempts[key]?.lockedUntil;
  return until && until > nowMs ? until - nowMs : 0;
}

export function recordFailure(attempts: Attempts, key: string, nowMs: number): Attempts {
  const previous = attempts[key];
  const fresh = !previous || nowMs - previous.first > WINDOW_MS;
  const count = fresh ? 1 : previous.count + 1;
  return {
    ...attempts,
    [key]: {
      count,
      first: fresh ? nowMs : previous.first,
      lockedUntil: count >= MAX_ATTEMPTS ? nowMs + LOCK_MS : undefined,
    },
  };
}

export function clearFailures(attempts: Attempts, key: string): Attempts {
  if (!(key in attempts)) return attempts;
  const { [key]: _removed, ...rest } = attempts;
  void _removed;
  return rest;
}

export const minutesText = (ms: number) => {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
};
