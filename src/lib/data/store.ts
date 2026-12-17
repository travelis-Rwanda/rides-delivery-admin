import { buildSeed, type SeedData } from './seed';

// The preview keeps its data in memory, so changes last until the server
// restarts. The real backend replaces this file; nothing else touches the data
// directly. Kept on globalThis so a hot reload does not reset it.
const holder = globalThis as typeof globalThis & {
  __ridesAdminStore?: SeedData;
};

// Only call this at request time, after the request has started.
export function getStore(): SeedData {
  // The demo staff accounts share a known password, so they exist only outside
  // production.
  return (holder.__ridesAdminStore ??= buildSeed(Date.now(), {
    demoStaff: process.env.NODE_ENV !== 'production',
  }));
}
