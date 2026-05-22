import { redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import type { PageServerLoad } from './$types';

function accountsUrl() {
	return (
		env.ACCOUNTS_URL ??
		(import.meta.env.DEV
			? 'https://dev-accounts.ctu-moalboal.online'
			: 'https://accounts.ctu-moalboal.online')
	);
}

function callbackUrl() {
	return (
		env.ORIGIN ??
		(import.meta.env.DEV
			? 'https://dev-angtagapub.ctu-moalboal.online'
			: 'https://angtagapub.ctu-moalboal.online')
	);
}

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(302, '/admin');
	redirect(302, `${accountsUrl()}/login?callbackUrl=${encodeURIComponent(callbackUrl())}`);
};
