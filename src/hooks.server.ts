import type { Handle } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import { building } from '$app/environment';
import { eq } from 'drizzle-orm';
import { auth } from '$lib/server/auth';
import { authDb } from '$lib/server/db/auth-db';
import { user as authUser } from '$lib/server/db/auth.schema.mysql';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { isMember } from '$lib/server/members';

// Open database connections would keep the process alive until systemd kills it, with the site down.
// The adapter sends this event once the running requests are answered.
process.once('sveltekit:shutdown' as NodeJS.Signals, () => process.exit(0));

// This app's UI never calls Better Auth's HTTP API: sign-in happens on Accounts, and /logout and
// /account-switch call Better Auth on the server. So nothing under /api/auth is served here.
function isAuthApiPath(pathname: string): boolean {
	let p = pathname;
	try {
		p = decodeURIComponent(pathname);
	} catch {
		// malformed escape: judge the raw path
	}
	p = p.toLowerCase().replace(/\\/g, '/').replace(/\/{2,}/g, '/');
	return p === '/api/auth' || p.startsWith('/api/auth/');
}

type BanFields = { banned?: boolean | null; banExpires?: Date | string | null };

/** True while the shared auth user is banned and the ban has not expired. */
async function isBanned(user: { id: string } & BanFields): Promise<boolean> {
	let { banned, banExpires } = user;
	if (banned === undefined) {
		// The session user only carries these when the admin plugin is loaded; read the auth DB.
		const [row] = await authDb
			.select({ banned: authUser.banned, banExpires: authUser.banExpires })
			.from(authUser)
			.where(eq(authUser.id, user.id))
			.limit(1);
		banned = row?.banned;
		banExpires = row?.banExpires;
	}
	if (!banned) return false;
	if (!banExpires) return true;
	return new Date(banExpires).getTime() > Date.now();
}

const handleBetterAuth: Handle = async ({ event, resolve }) => {
	if (isAuthApiPath(event.url.pathname)) return new Response('Not Found', { status: 404 });

	const session = await auth.api.getSession({ headers: event.request.headers });

	if (session && !(await isBanned(session.user))) {
		const role = await isMember(session.user.id);
		event.locals.session = session.session;
		event.locals.user = {
			id: session.user.id,
			name: session.user.name,
			email: session.user.email,
			image: session.user.image,
			role
		};
	}

	return svelteKitHandler({ event, resolve, auth, building });
};

const SECURITY_HEADERS: Record<string, string> = {
	'x-content-type-options': 'nosniff',
	'referrer-policy': 'strict-origin-when-cross-origin',
	'x-frame-options': 'SAMEORIGIN'
};

const handleSecurityHeaders: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
		try {
			if (!response.headers.has(name)) response.headers.set(name, value);
		} catch {
			// immutable headers (e.g. a fetch()ed response passed through): leave as is
		}
	}
	return response;
};

export const handle: Handle = sequence(handleSecurityHeaders, handleBetterAuth);
