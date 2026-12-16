// Small, pure formatting helpers shared by the admin CMS pages.
// All calendar output is pinned to Manila time so server render and hydration agree.

export const NEWSROOM_TZ = 'Asia/Manila';

type DateLike = Date | string | number | null | undefined;

function toDate(d: DateLike): Date | null {
	if (d === null || d === undefined || d === '') return null;
	const date = d instanceof Date ? d : new Date(d);
	return Number.isNaN(date.getTime()) ? null : date;
}

/** "May 21 · 6:30 PM" */
export function fmtDateTime(d: DateLike): string {
	const date = toDate(d);
	if (!date) return '';
	const day = date.toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		timeZone: NEWSROOM_TZ
	});
	const time = date.toLocaleTimeString('en-US', {
		hour: 'numeric',
		minute: '2-digit',
		timeZone: NEWSROOM_TZ
	});
	return `${day} · ${time}`;
}

/** "Dec 16, 2026 · 3:04 PM" */
export function fmtFull(d: DateLike): string {
	const date = toDate(d);
	if (!date) return '';
	const day = date.toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: NEWSROOM_TZ
	});
	const time = date.toLocaleTimeString('en-US', {
		hour: 'numeric',
		minute: '2-digit',
		timeZone: NEWSROOM_TZ
	});
	return `${day} · ${time}`;
}

/** "12 min ago", "2h ago", "yesterday", "3 days ago", or a date for anything older. */
export function relTime(d: DateLike, now: number): string {
	const date = toDate(d);
	if (!date) return '';
	const s = Math.round((now - date.getTime()) / 1000);
	if (s < 60) return 'just now';
	const m = Math.floor(s / 60);
	if (m < 60) return `${m} min ago`;
	const h = Math.floor(m / 60);
	if (h < 24) return `${h}h ago`;
	const days = Math.floor(h / 24);
	if (days === 1) return 'yesterday';
	if (days < 7) return `${days} days ago`;
	return date.toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		timeZone: NEWSROOM_TZ
	});
}

/** "4h 12m" until a future date; "" when not in the future. */
export function untilLabel(d: DateLike, now: number): string {
	const date = toDate(d);
	if (!date) return '';
	const mins = Math.round((date.getTime() - now) / 60000);
	if (mins <= 0) return '';
	const days = Math.floor(mins / 1440);
	const h = Math.floor((mins % 1440) / 60);
	const m = mins % 60;
	if (days > 0) return `${days}d ${h}h`;
	if (h > 0) return `${h}h ${m}m`;
	return `${m}m`;
}

export function initials(name: string | null | undefined, max = 2): string {
	return (name ?? '')
		.split(/\s+/)
		.filter(Boolean)
		.map((p) => p[0])
		.slice(0, max)
		.join('')
		.toUpperCase();
}

/** Word count of an HTML string (tags stripped). */
export function wordCount(html: string | null | undefined): number {
	if (!html) return 0;
	const text = html
		.replace(/<[^>]+>/g, ' ')
		.replace(/&nbsp;|&#160;/g, ' ')
		.replace(/&[a-z#0-9]+;/gi, 'x')
		.trim();
	return text ? text.split(/\s+/).length : 0;
}

export const WORDS_PER_MINUTE = 220;

/** "3m 12s" for a number of seconds. */
export function fmtDuration(seconds: number): string {
	const s = Math.max(0, Math.round(seconds));
	const m = Math.floor(s / 60);
	const r = s % 60;
	if (m === 0) return `${r}s`;
	return `${m}m ${String(r).padStart(2, '0')}s`;
}

/** Compact number: 4800 -> "4.8k". */
export function compact(n: number): string {
	if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
	if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
	return String(n);
}

/** Display status used across the CMS (scheduled = published with a future date). */
export type DisplayStatus = 'draft' | 'review' | 'scheduled' | 'published' | 'archived';

export function displayStatus(status: string, publishedAt: DateLike, now: number): DisplayStatus {
	if (status === 'pending') return 'review';
	if (status === 'published') {
		const d = toDate(publishedAt);
		return d && d.getTime() > now ? 'scheduled' : 'published';
	}
	if (status === 'archived') return 'archived';
	return 'draft';
}
