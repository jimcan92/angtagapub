import type { Handle } from '@sveltejs/kit';
import { building } from '$app/environment';
import { auth } from '$lib/server/auth';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { isMember } from '$lib/server/members';

const handleBetterAuth: Handle = async ({ event, resolve }) => {
	const session = await auth.api.getSession({ headers: event.request.headers });

	if (session) {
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

export const handle: Handle = handleBetterAuth;
