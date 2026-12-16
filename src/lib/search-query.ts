// Pure helpers for the public /search page.

export const SEARCH_MIN = 2;
export const SEARCH_MAX = 100;

/** Escape character used with `LIKE ... ESCAPE '!'` (works whatever the SQL mode). */
export const LIKE_ESCAPE = '!';

/** Escape LIKE wildcards so user text matches literally. Pair with ESCAPE '!'. */
export function escapeLike(input: string): string {
	return input.replace(/[!%_]/g, (c) => `!${c}`);
}

/** "%term%" pattern for a contains-match. */
export function containsPattern(input: string): string {
	return `%${escapeLike(input)}%`;
}

/** Trimmed, whitespace-collapsed query capped at 100 chars; '' when shorter than 2 chars. */
export function normalizeQuery(raw: string | null | undefined): string {
	const q = (raw ?? '').replace(/\s+/g, ' ').trim().slice(0, SEARCH_MAX).trim();
	return q.length >= SEARCH_MIN ? q : '';
}
