import assert from 'node:assert/strict';
import { test } from 'node:test';

import { can, isRole, permissionsOf, roles } from '../src/lib/permissions';
import type { Permission } from '../src/lib/types';

const everything: Permission[] = [
  'reviews.view', 'reviews.decide', 'deliveries.view', 'people.view',
  'people.suspend', 'staff.manage', 'audit.view',
];

test('the owner can do everything', () => {
  for (const p of everything) assert.equal(can('owner', p), true, p);
});

test('only the owner manages staff and reads the audit log', () => {
  for (const role of roles.filter((r) => r !== 'owner')) {
    assert.equal(can(role, 'staff.manage'), false, role);
    assert.equal(can(role, 'audit.view'), false, role);
  }
});

test('a reviewer decides registrations but cannot suspend anyone', () => {
  assert.equal(can('reviewer', 'reviews.decide'), true);
  assert.equal(can('reviewer', 'people.suspend'), false);
});

test('support suspends accounts but cannot decide registrations', () => {
  assert.equal(can('support', 'people.suspend'), true);
  assert.equal(can('support', 'reviews.decide'), false);
  assert.equal(can('support', 'reviews.view'), true);
});

test('finance only reads: no decisions, no suspensions, no registrations', () => {
  assert.equal(can('finance', 'deliveries.view'), true);
  assert.equal(can('finance', 'people.view'), true);
  for (const p of ['reviews.view', 'reviews.decide', 'people.suspend'] as const)
    assert.equal(can('finance', p), false, p);
});

test('nobody can change something they cannot also see', () => {
  for (const role of roles) {
    if (can(role, 'reviews.decide')) assert.ok(can(role, 'reviews.view'), role);
    if (can(role, 'people.suspend')) assert.ok(can(role, 'people.view'), role);
  }
});

test('the list of permissions per role matches what can() says', () => {
  for (const role of roles)
    for (const p of everything)
      assert.equal(permissionsOf(role).includes(p), can(role, p));
});

test('only the four roles are valid', () => {
  for (const r of roles) assert.equal(isRole(r), true);
  for (const bad of ['admin', 'OWNER', '', undefined, null, 4])
    assert.equal(isRole(bad), false, String(bad));
});
