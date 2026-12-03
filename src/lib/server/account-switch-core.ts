// Pure helpers for the account switcher (no SvelteKit imports, so tests can load them).

export type DeviceSession = {
	session: { token: string; userId: string; expiresAt: Date | string };
	user: { id: string; name: string; email: string; image?: string | null };
};

/** What the browser gets. Never includes a session token. */
export type SwitchableAccount = {
	userId: string;
	name: string;
	email: string;
	image: string | null;
	active: boolean;
};

/**
 * One row per user, the signed-in (active) user first. The active user is always listed,
 * even when its session predates multiSession and so has no `_multi-` cookie yet.
 */
export function toSwitchableAccounts(
	deviceSessions: DeviceSession[],
	current: { id: string; name: string; email: string; image: string | null }
): SwitchableAccount[] {
	const rows: SwitchableAccount[] = [
		{
			userId: current.id,
			name: current.name,
			email: current.email,
			image: current.image,
			active: true
		}
	];
	for (const { user } of deviceSessions) {
		if (rows.some((row) => row.userId === user.id)) continue;
		rows.push({
			userId: user.id,
			name: user.name,
			email: user.email,
			image: user.image ?? null,
			active: false
		});
	}
	return rows;
}

/** The session token for `userId`, only if it is one of this browser's other signed-in accounts. */
export function tokenForUser(
	deviceSessions: DeviceSession[],
	userId: string,
	currentUserId: string
) {
	if (!userId || userId === currentUserId) return null;
	return deviceSessions.find((entry) => entry.user.id === userId)?.session.token ?? null;
}
