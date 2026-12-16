// Maps category slugs to the tag/desk colors used in the design system.

/** Old Bisaya desk slugs, renamed to English on 2026-12-16. Kept so old links redirect. */
export const LEGACY_DESK_SLUGS: Record<string, string> = {
	balita: 'news',
	lantugi: 'opinion',
	dula: 'sports',
	sugilanon: 'features',
	kampus: 'campus'
};

export function deskTagClass(slug?: string | null): string {
	if (!slug) return 'tag-default';
	const s = slug.toLowerCase();
	if (s.includes('editorial') || s.includes('opinion')) return 'tag-editorial';
	if (s.includes('feature')) return 'tag-features';
	if (s.includes('sport')) return 'tag-sports';
	if (s.includes('literary') || s.includes('lit')) return 'tag-literary';
	if (s.includes('sci') || s.includes('tech')) return 'tag-scitech';
	if (s.includes('photo')) return 'tag-photo';
	return 'tag-news';
}

export function deskColor(slug?: string | null): string {
	if (!slug) return 'var(--color-orange)';
	const s = slug.toLowerCase();
	if (s.includes('editorial') || s.includes('opinion')) return 'var(--color-ink)';
	if (s.includes('feature')) return 'var(--color-sea)';
	if (s.includes('sport')) return 'var(--color-leaf)';
	if (s.includes('literary') || s.includes('lit')) return '#7a4b27';
	if (s.includes('sci') || s.includes('tech')) return 'var(--color-orange-deep)';
	if (s.includes('photo')) return 'var(--color-ink)';
	return 'var(--color-orange)';
}

export function readingMinutes(text?: string | null): number {
	if (!text) return 1;
	const words = text.trim().split(/\s+/).length;
	return Math.max(1, Math.round(words / 220));
}

/** Word count based read time for HTML or plain text bodies. */
export function readMinutesFromHtml(html?: string | null): number {
	if (!html) return 1;
	return readingMinutes(html.replace(/<[^>]*>/g, ' '));
}

export function toRoman(n: number): string {
	if (!Number.isFinite(n) || n <= 0) return '';
	const pairs: [number, string][] = [
		[1000, 'M'],
		[900, 'CM'],
		[500, 'D'],
		[400, 'CD'],
		[100, 'C'],
		[90, 'XC'],
		[50, 'L'],
		[40, 'XL'],
		[10, 'X'],
		[9, 'IX'],
		[5, 'V'],
		[4, 'IV'],
		[1, 'I']
	];
	let out = '';
	let rem = Math.floor(n);
	for (const [v, s] of pairs) {
		while (rem >= v) {
			out += s;
			rem -= v;
		}
	}
	return out;
}

/** "Vol. XXIV · No. 09" for a given date, using the same rule as the utility bar. */
export function issueLabel(date: Date, volumeStartYear: number): string {
	const vol = toRoman(date.getFullYear() - (volumeStartYear || 2002));
	const no = String(Math.max(1, Math.ceil(((date.getMonth() + 1) * 3) / 4))).padStart(2, '0');
	return `Vol. ${vol} · No. ${no}`;
}

/** ISO-8601 week number. */
export function isoWeek(date: Date): number {
	const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
	const day = d.getUTCDay() || 7;
	d.setUTCDate(d.getUTCDate() + 4 - day);
	const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
	return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}
