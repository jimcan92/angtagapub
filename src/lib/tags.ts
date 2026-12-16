// Pure helpers for topic tags. Shared by the editor (client) and the server.

export const TAG_SLUG_MAX = 64;
export const TAG_NAME_MAX = 100;
export const TAGS_PER_POST_MAX = 20;

/** URL slug for a tag name, e.g. "Campus Safety" -> "campus-safety". Max 64 chars. */
export function tagSlug(name: string): string {
	return name
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, TAG_SLUG_MAX)
		.replace(/-+$/g, '');
}

/** Tidy a typed tag name: trim, collapse whitespace, strip commas, cap length. */
export function cleanTagName(name: string): string {
	return name.replace(/,/g, ' ').replace(/\s+/g, ' ').trim().slice(0, TAG_NAME_MAX).trim();
}

/**
 * Clean, de-duplicate (by slug, first spelling wins) and cap a list of tag names.
 * Names that produce an empty slug are dropped.
 */
export function normalizeTagNames(
	values: Iterable<unknown>,
	max = TAGS_PER_POST_MAX
): { slug: string; name: string }[] {
	const out: { slug: string; name: string }[] = [];
	const seen = new Set<string>();
	for (const v of values) {
		if (typeof v !== 'string') continue;
		const name = cleanTagName(v);
		const slug = tagSlug(name);
		if (!name || !slug || seen.has(slug)) continue;
		seen.add(slug);
		out.push({ slug, name });
		if (out.length >= max) break;
	}
	return out;
}
