import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tokenForUser, toSwitchableAccounts } from '../src/lib/server/account-switch-core.ts';

const entry = (userId: string, token: string) => ({
	session: { token, userId, expiresAt: new Date(Date.now() + 60_000) },
	user: { id: userId, name: `User ${userId}`, email: `${userId}@ctu.test`, image: null }
});
const admin = { id: 'admin', name: 'Admin', email: 'admin@ctu.test', image: null };

test('lists the active account first and never exposes tokens', () => {
	const rows = toSwitchableAccounts([entry('student', 'tok-s'), entry('admin', 'tok-a')], admin);
	assert.deepEqual(
		rows.map((r) => [r.userId, r.active]),
		[
			['admin', true],
			['student', false]
		]
	);
	assert.ok(!JSON.stringify(rows).includes('tok-'));
});

test('lists the active account even without a multi-session cookie', () => {
	assert.deepEqual(
		toSwitchableAccounts([], admin).map((r) => r.userId),
		['admin']
	);
});

test('only switches to another account this browser holds', () => {
	const held = [entry('student', 'tok-s'), entry('admin', 'tok-a')];
	assert.equal(tokenForUser(held, 'student', 'admin'), 'tok-s');
	assert.equal(tokenForUser(held, 'admin', 'admin'), null);
	assert.equal(tokenForUser(held, 'stranger', 'admin'), null);
	assert.equal(tokenForUser(held, '', 'admin'), null);
});
