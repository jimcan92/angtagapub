import { error, redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		redirect(302, `/login?next=${encodeURIComponent(url.pathname)}`);
	}
	if (!locals.user.role) error(403, 'Editorial board membership required');
	return {
		user: locals.user,
		role: locals.user.role
	};
};
