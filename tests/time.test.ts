import assert from 'node:assert/strict';
import { test } from 'node:test';

import { startOfKigaliDay, timeAgo } from '../src/lib/time';

// Kigali is UTC+2, so its midnight is 22:00 UTC the evening before.
test('a day in Kigali starts at 22:00 UTC the evening before', () => {
  const noon = Date.parse('2026-11-20T12:00:00Z');
  assert.equal(startOfKigaliDay(noon), Date.parse('2026-11-19T22:00:00Z'));
});

test('the day rolls over at Kigali midnight, not UTC midnight', () => {
  const justBefore = Date.parse('2026-11-20T21:59:59Z'); // 23:59:59 in Kigali
  const justAfter = Date.parse('2026-11-20T22:00:00Z'); // 00:00:00 the next day
  assert.equal(startOfKigaliDay(justBefore), Date.parse('2026-11-19T22:00:00Z'));
  assert.equal(startOfKigaliDay(justAfter), Date.parse('2026-11-20T22:00:00Z'));
});

test('times are described the way people say them', () => {
  const now = Date.parse('2026-11-20T12:00:00Z');
  const ago = (ms: number) => new Date(now - ms).toISOString();
  assert.equal(timeAgo(ago(20_000), now), 'just now');
  assert.equal(timeAgo(ago(5 * 60_000), now), '5 min ago');
  assert.equal(timeAgo(ago(3 * 3_600_000), now), '3 h ago');
  assert.equal(timeAgo(ago(24 * 3_600_000), now), '1 day ago');
  assert.equal(timeAgo(ago(3 * 24 * 3_600_000), now), '3 days ago');
  // A time slightly in the future never shows a negative.
  assert.equal(timeAgo(new Date(now + 60_000).toISOString(), now), 'just now');
});
