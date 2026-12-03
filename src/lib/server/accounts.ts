import { env } from '$env/dynamic/private';
import type { RequestEvent } from '@sveltejs/kit';

const SELF_HOST = 'angtagapub.ctu-moalboal.online';

export function getAccountsUrl() {
	return env.ACCOUNTS_URL ?? 'https://accounts.ctu-moalboal.online';
}

export function getCallbackUrl(event: Pick<RequestEvent, 'url' | 'request'>) {
	if (import.meta.env.DEV) {
		return event.url.hostname.endsWith('.ctu-moalboal.online')
			? 'https://' + event.url.host
			: event.url.origin;
	}
	if (env.ORIGIN) return env.ORIGIN;

	const forwardedHost = event.request.headers.get('x-forwarded-host');
	const host =
		forwardedHost && forwardedHost.endsWith('.ctu-moalboal.online') ? forwardedHost : SELF_HOST;
	return `https://${host}`;
}

export function getAccountsLoginUrl(event: Pick<RequestEvent, 'url' | 'request'>) {
	return `${getAccountsUrl()}/login?callbackUrl=${encodeURIComponent(getCallbackUrl(event))}`;
}

export function getAccountsAddAccountUrl(event: Pick<RequestEvent, 'url' | 'request'>) {
	return `${getAccountsUrl()}/login?add=1&callbackUrl=${encodeURIComponent(getCallbackUrl(event) + '/')}`;
}
