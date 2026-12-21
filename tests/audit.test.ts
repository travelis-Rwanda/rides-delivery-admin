import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  MAX_AUDIT_ENTRIES,
  appendAudit,
  auditActionLabels,
  filterAudit,
  parseAuditFilter,
} from '../src/lib/audit';
import type { AuditEntry } from '../src/lib/types';

const actor = { id: 'owner', name: 'Rides Admin', role: 'owner' as const };
const at = (m: number) => new Date(Date.UTC(2026, 10, 20, 10, m)).toISOString();
const target = (id: string, label = id) => ({ type: 'review' as const, id, label });

function sample(): AuditEntry[] {
  let log: AuditEntry[] = [];
  log = appendAudit(log, actor, 'auth.sign_in', { type: 'session', id: 'owner', label: 'Rides Admin' }, at(0));
  log = appendAudit(log, actor, 'review.approve', target('REV-1', 'Inka Grill'), at(5));
  log = appendAudit(log, actor, 'review.reject', target('REV-2', 'QuickMart'), at(9), '  Licence missing  ');
  log = appendAudit(log, { ...actor, id: 'STF-1', name: 'Rebecca', role: 'support' }, 'person.suspend',
    { type: 'customer', id: 'cus-9', label: 'Aline Mutesi' }, at(12), 'Fake requests');
  return log;
}

test('entries are added in order with their own ids and the actor’s details', () => {
  const log = sample();
  assert.deepEqual(log.map((e) => e.id), ['AUD-1', 'AUD-2', 'AUD-3', 'AUD-4']);
  assert.equal(log[1].actorName, 'Rides Admin');
  assert.equal(log[3].actorRole, 'support');
  assert.equal(log[1].targetLabel, 'Inka Grill');
});

test('a detail is trimmed, and an empty one is dropped', () => {
  const log = sample();
  assert.equal(log[2].detail, 'Licence missing');
  assert.equal(log[1].detail, undefined);
});

test('adding an entry never changes or removes the earlier ones', () => {
  const log = sample();
  const before = JSON.stringify(log);
  const next = appendAudit(log, actor, 'auth.sign_out', { type: 'session', id: 'owner', label: 'x' }, at(30));
  assert.equal(JSON.stringify(log), before);
  assert.equal(JSON.stringify(next.slice(0, 4)), before);
});

test('the log keeps only the newest entries once it is too long', () => {
  let log: AuditEntry[] = [];
  for (let i = 0; i < MAX_AUDIT_ENTRIES + 5; i++)
    log = appendAudit(log, actor, 'auth.sign_in', { type: 'session', id: 'owner', label: 'x' }, at(0));
  assert.equal(log.length, MAX_AUDIT_ENTRIES);
  assert.equal(log[log.length - 1].id, `AUD-${MAX_AUDIT_ENTRIES + 5}`);
  assert.equal(log[0].id, 'AUD-6');
});

test('every action has a readable label', () => {
  for (const label of Object.values(auditActionLabels)) assert.ok(label.length > 3);
});

test('the filter defaults to everything and ignores nonsense', () => {
  assert.deepEqual(parseAuditFilter({}), { group: 'all', q: '' });
  assert.deepEqual(parseAuditFilter({ group: 'nope', q: ' x ' }), { group: 'all', q: 'x' });
  assert.equal(parseAuditFilter({ group: 'staff' }).group, 'staff');
});

test('entries come newest first and can be narrowed by kind of action', () => {
  const log = sample();
  assert.deepEqual(filterAudit(log, { group: 'all', q: '' }).map((e) => e.id), ['AUD-4', 'AUD-3', 'AUD-2', 'AUD-1']);
  assert.deepEqual(filterAudit(log, { group: 'registrations', q: '' }).map((e) => e.id), ['AUD-3', 'AUD-2']);
  assert.deepEqual(filterAudit(log, { group: 'people', q: '' }).map((e) => e.id), ['AUD-4']);
  assert.deepEqual(filterAudit(log, { group: 'access', q: '' }).map((e) => e.id), ['AUD-1']);
  assert.deepEqual(filterAudit(log, { group: 'staff', q: '' }), []);
  assert.deepEqual(filterAudit(log, { group: 'money', q: '' }), []);
});

test('money actions have their own group and labels', () => {
  let log: AuditEntry[] = [];
  log = appendAudit(log, actor, 'payment.refund', { type: 'payment', id: 'PAY-1', label: 'PAY-1' }, at(1), 'Damaged');
  log = appendAudit(log, actor, 'payout.paid', { type: 'payout', id: 'PO-1', label: 'PO-1' }, at(2), 'REF123');
  log = appendAudit(log, actor, 'auth.sign_in', { type: 'session', id: 'owner', label: 'x' }, at(3));
  assert.deepEqual(filterAudit(log, { group: 'money', q: '' }).map((e) => e.id), ['AUD-2', 'AUD-1']);
  assert.equal(auditActionLabels['payment.export'], 'Exported payments');
  assert.equal(auditActionLabels['payout.cancel'], 'Cancelled a payout');
});

test('entries can be found by who, what or why', () => {
  const log = sample();
  const ids = (q: string) => filterAudit(log, { group: 'all', q }).map((e) => e.id);
  assert.deepEqual(ids('rebecca'), ['AUD-4']);
  assert.deepEqual(ids('quickmart'), ['AUD-3']);
  assert.deepEqual(ids('licence'), ['AUD-3']);
  assert.deepEqual(ids('suspended'), ['AUD-4']);
  assert.deepEqual(ids('nothing-like-this'), []);
});
