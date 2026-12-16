// Pure email check for the newsletter form (server validates again).

export const EMAIL_MAX = 191;

/** Lower-cased, trimmed email, or '' when it does not look like an address. */
export function normalizeEmail(raw: unknown): string {
	if (typeof raw !== 'string') return '';
	const email = raw.trim().toLowerCase();
	if (email.length < 3 || email.length > EMAIL_MAX) return '';
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '';
}
