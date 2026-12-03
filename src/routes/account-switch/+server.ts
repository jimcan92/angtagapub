import { error, json } from '@sveltejs/kit';
import { auth } from '$lib/server/auth';
import { getAccountsAddAccountUrl } from '$lib/server/accounts';
import { isMember } from '$lib/server/members';
import {
	tokenForUser,
	toSwitchableAccounts,
	type DeviceSession
} from '$lib/server/account-switch-core';
import type { RequestHandler } from './$types';

// Google-style account switching over Better Auth's multiSession plugin. Everything runs on the
// server: the browser only ever sees user ids, never session tokens, and it can only switch to
// sessions whose signed `ctu.session_token_multi-*` cookie it already holds.

type UserWithRole = { role?: string | null };

async function load(headers: Headers) {
	const current = await auth.api.getSession({ headers }).catch(() => null);
	if (!current) error(401, 'Not signed in.');
	const deviceSessions = ((await auth.api.listDeviceSessions({ headers }).catch(() => [])) ??
		[]) as DeviceSession[];
	return { current, deviceSessions };
}

/**
 * Short role label per account: the Better Auth role (`user.role`) when present, otherwise this
 * app's editorial membership role. Cosmetic only.
 */
async function rolesFor(
	currentUserId: string,
	currentRole: string | null | undefined,
	deviceSessions: DeviceSession[],
	userIds: string[]
): Promise<Map<string, string>> {
	const roles = new Map<string, string>();
	if (currentRole) roles.set(currentUserId, currentRole);

	for (const { user } of deviceSessions) {
		const role = (user as UserWithRole).role;
		if (role) roles.set(user.id, role);
	}

	await Promise.all(
		userIds
			.filter((userId) => !roles.has(userId))
			.map(async (userId) => {
				try {
					const role = await isMember(userId);
					if (role) roles.set(userId, role);
				} catch {
					// Roles are cosmetic; a failed lookup must not break switching.
				}
			})
	);

	return roles;
}

export const GET: RequestHandler = async (event) => {
	const { current, deviceSessions } = await load(event.request.headers);
	const accounts = toSwitchableAccounts(deviceSessions, {
		id: current.user.id,
		name: current.user.name,
		email: current.user.email,
		image: current.user.image ?? null
	});
	const roles = await rolesFor(
		current.user.id,
		(current.user as UserWithRole).role,
		deviceSessions,
		accounts.map((account) => account.userId)
	);
	const withRoles = accounts.map((account) => ({
		...account,
		role: roles.get(account.userId) ?? null
	}));
	event.setHeaders({ 'cache-control': 'no-store' });
	return json({ accounts: withRoles, addAccountHref: getAccountsAddAccountUrl(event) });
};

// Form posts only, so SvelteKit's CSRF origin check applies.
export const POST: RequestHandler = async ({ request }) => {
	const form = await request.formData();
	const intent = String(form.get('intent') ?? '');
	const { current, deviceSessions } = await load(request.headers);
	const others = deviceSessions.filter((entry) => entry.user.id !== current.user.id);

	if (intent === 'switch') {
		const token = tokenForUser(deviceSessions, String(form.get('userId') ?? ''), current.user.id);
		if (!token) error(400, 'That account is not signed in on this browser.');
		await auth.api
			.setActiveSession({ body: { sessionToken: token }, headers: request.headers })
			.catch(() => error(400, 'That account is no longer signed in. Add it again.'));
		return json({ ok: true });
	}

	if (intent === 'signout-current') {
		// Last account: the normal /logout (sign out of everything) does the same job.
		if (others.length === 0) return json({ ok: true, signedOutAll: true });
		try {
			// Deletes this session and makes the next signed-in account active.
			await auth.api.revokeDeviceSession({
				body: { sessionToken: current.session.token },
				headers: request.headers
			});
		} catch {
			// Sessions from before multiSession have no _multi- cookie, so revoke them directly.
			await auth.api.revokeSession({
				body: { token: current.session.token },
				headers: request.headers
			});
			await auth.api.setActiveSession({
				body: { sessionToken: others[0].session.token },
				headers: request.headers
			});
		}
		return json({ ok: true, signedOutAll: false });
	}

	error(400, 'Unknown action.');
};
