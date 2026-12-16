import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanTagName, normalizeTagNames, tagSlug } from '../src/lib/tags.ts';
import { containsPattern, escapeLike, normalizeQuery } from '../src/lib/search-query.ts';
import { addDays, dayRange, manilaDay } from '../src/lib/manila-date.ts';

test('tagSlug makes url-safe slugs capped at 64 chars', () => {
	assert.equal(tagSlug('Campus Safety'), 'campus-safety');
	assert.equal(tagSlug('  Cañedo & Co.  '), 'canedo-co');
	assert.equal(tagSlug('!!!'), '');
	const long = tagSlug('a'.repeat(63) + ' b');
	assert.ok(long.length <= 64);
	assert.ok(!long.endsWith('-'));
});

test('cleanTagName trims, collapses whitespace and drops commas', () => {
	assert.equal(cleanTagName('  USC ,  Budget '), 'USC Budget');
	assert.equal(cleanTagName('x'.repeat(150)).length, 100);
});

test('normalizeTagNames dedupes by slug and caps the list', () => {
	assert.deepEqual(normalizeTagNames(['USC', 'usc', ' Budget ', '', '%%', 3]), [
		{ slug: 'usc', name: 'USC' },
		{ slug: 'budget', name: 'Budget' }
	]);
	const many = normalizeTagNames(
		Array.from({ length: 30 }, (_, i) => `t${i}`),
		20
	);
	assert.equal(many.length, 20);
});

test('escapeLike escapes wildcards and the escape char', () => {
	assert.equal(escapeLike('50%_off!'), '50!%!_off!!');
	assert.equal(containsPattern('a_b'), '%a!_b%');
	assert.equal(escapeLike('plain'), 'plain');
});

test('normalizeQuery enforces 2..100 chars', () => {
	assert.equal(normalizeQuery(' a '), '');
	assert.equal(normalizeQuery(null), '');
	assert.equal(normalizeQuery('  dorm   fire '), 'dorm fire');
	assert.equal(normalizeQuery('x'.repeat(150)).length, 100);
});

test('manilaDay uses UTC+8 calendar days', () => {
	// 2026-12-16 17:30 UTC is already Dec 17 in Manila.
	assert.equal(manilaDay(new Date('2026-12-16T17:30:00Z')), '2026-12-17');
	assert.equal(manilaDay(new Date('2026-12-16T15:59:00Z')), '2026-12-16');
});

test('addDays and dayRange walk calendar days', () => {
	assert.equal(addDays('2026-12-31', 1), '2027-01-01');
	assert.equal(addDays('2026-03-01', -1), '2026-02-28');
	assert.deepEqual(dayRange('2026-12-30', '2027-01-01'), [
		'2026-12-30',
		'2026-12-31',
		'2027-01-01'
	]);
	assert.deepEqual(dayRange('2026-12-02', '2026-12-01'), []);
});

import { normalizeEmail } from '../src/lib/newsletter.ts';

test('normalizeEmail lower-cases and rejects bad addresses', () => {
	assert.equal(normalizeEmail('  Juan@CTU.edu.ph '), 'juan@ctu.edu.ph');
	assert.equal(normalizeEmail('nope'), '');
	assert.equal(normalizeEmail('a@b'), '');
	assert.equal(normalizeEmail('a b@c.de'), '');
	assert.equal(normalizeEmail(42), '');
	assert.equal(normalizeEmail(`${'x'.repeat(190)}@a.co`), '');
});
