import assert from 'node:assert/strict';
import { test } from 'node:test';

import { verifyPassword } from '../src/lib/password';
import { changeRole, createStaff, setActive, staffProblem } from '../src/lib/staff';
import type { StaffAccount } from '../src/lib/types';

const NOW = '2026-11-20T10:00:00.000Z';
const actor = { id: 'owner', name: 'Rides Admin' };
const good = { name: 'Rebecca Mukamana', email: 'Rebecca@Rides.test', role: 'reviewer', password: 'a-good-password-1' };

function account(id: string, role: StaffAccount['role'] = 'reviewer', active = true): StaffAccount {
  return { id, name: id, email: `${id.toLowerCase()}@rides.test`, role, active, passwordHash: 'x', createdAt: NOW, createdBy: 'o' };
}

test('a valid new account is created with a hashed password and a lowercase email', () => {
  const r = createStaff(good, [], actor, NOW);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.value.id, 'STF-1');
  assert.equal(r.value.email, 'rebecca@rides.test');
  assert.equal(r.value.role, 'reviewer');
  assert.equal(r.value.active, true);
  assert.equal(r.value.createdBy, 'Rides Admin');
  assert.ok(!r.value.passwordHash.includes('a-good-password-1'));
  assert.equal(verifyPassword('a-good-password-1', r.value.passwordHash), true);
});

test('ids carry on from the highest one, not from the count', () => {
  const r = createStaff({ ...good, email: 'new@rides.test' }, [account('STF-4'), account('STF-2')], actor, NOW);
  assert.ok(r.ok && r.value.id === 'STF-5');
});

test('names, emails, roles and passwords are all checked', () => {
  assert.match(staffProblem({ ...good, name: ' a ' }, []) ?? '', /name/i);
  assert.match(staffProblem({ ...good, name: 'x'.repeat(81) }, []) ?? '', /name/i);
  for (const email of ['', 'nobody', 'a@b', 'a b@c.rw', '@x.rw'])
    assert.match(staffProblem({ ...good, email }, []) ?? '', /valid email/, email);
  assert.match(staffProblem({ ...good, role: 'admin' }, []) ?? '', /role/i);
  assert.match(staffProblem({ ...good, password: 'short' }, []) ?? '', /at least/);
  assert.equal(staffProblem(good, []), undefined);
});

test('an email cannot be used twice, or be the owner’s', () => {
  assert.match(staffProblem({ ...good, email: 'STF-1@rides.test' }, [account('STF-1')]) ?? '', /already an account/);
  assert.match(staffProblem(good, [], 'rebecca@rides.test') ?? '', /already an account/);
  assert.match(staffProblem(good, [], '  REBECCA@rides.test ') ?? '', /already an account/);
});

test('a role can be changed, but not to the same one or an invalid one', () => {
  const list = [account('STF-1'), account('STF-2', 'support')];
  const r = changeRole(list, actor, 'STF-1', 'finance');
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.value.find((a) => a.id === 'STF-1')!.role, 'finance');
    assert.equal(r.value.find((a) => a.id === 'STF-2')!.role, 'support');
  }
  assert.equal(list[0].role, 'reviewer'); // the original is untouched
  assert.match((changeRole(list, actor, 'STF-1', 'reviewer') as { error: string }).error, /already/);
  assert.match((changeRole(list, actor, 'STF-1', 'boss') as { error: string }).error, /role/i);
  assert.match((changeRole(list, actor, 'STF-9', 'finance') as { error: string }).error, /no longer exists/);
});

test('nobody can change their own role or switch themselves off', () => {
  const list = [account('STF-1', 'owner')];
  const me = { id: 'STF-1' };
  assert.match((changeRole(list, me, 'STF-1', 'finance') as { error: string }).error, /own account/);
  assert.match((setActive(list, me, 'STF-1', false) as { error: string }).error, /own account/);
});

test('an account can be switched off and on again, once each time', () => {
  const list = [account('STF-1')];
  const off = setActive(list, actor, 'STF-1', false);
  assert.ok(off.ok && off.value[0].active === false);
  assert.match((setActive(off.ok ? off.value : [], actor, 'STF-1', false) as { error: string }).error, /already off/);
  const on = setActive(off.ok ? off.value : [], actor, 'STF-1', true);
  assert.ok(on.ok && on.value[0].active === true);
  assert.match((setActive(list, actor, 'STF-1', true) as { error: string }).error, /already on/);
  assert.equal(list[0].active, true);
});
