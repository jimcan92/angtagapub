// Calendar days in newsroom (Asia/Manila, UTC+8, no DST) time, as yyyy-mm-dd strings.

export const MANILA_TZ = 'Asia/Manila';
const DAY_MS = 24 * 60 * 60 * 1000;

/** yyyy-mm-dd of the given instant in Manila time. */
export function manilaDay(d: Date = new Date()): string {
	return d.toLocaleDateString('en-CA', { timeZone: MANILA_TZ });
}

/** yyyy-mm-dd that is `days` calendar days after (or before, if negative) a yyyy-mm-dd day. */
export function addDays(day: string, days: number): string {
	const [y, m, d] = day.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Inclusive list of yyyy-mm-dd days from `from` to `to` (empty if from > to). */
export function dayRange(from: string, to: string): string[] {
	const out: string[] = [];
	for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
	return out;
}
