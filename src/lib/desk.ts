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
