import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { auth } from '$lib/server/auth';

function appendSetCookieHeaders(source: Response, target: Headers) {
	const getSetCookie = (source.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie;
	const setCookies = getSetCookie?.call(source.headers) ?? [];

	if (setCookies.length > 0) {
		for (const cookie of setCookies) target.append('set-cookie', cookie);
		return;
	}

	const setCookie = source.headers.get('set-cookie');
	if (setCookie) target.append('set-cookie', setCookie);
}

function expireSharedAuthCookies(headers: Headers) {
	const names = [
		'ctu.session_token',
		'__Secure-ctu.session_token',
		'ctu.session_data',
		'__Secure-ctu.session_data',
		'ctu.account_data',
		'__Secure-ctu.account_data',
		'ctu.dont_remember',
		'__Secure-ctu.dont_remember'
	];

	for (const name of names) {
		headers.append(
			'set-cookie',
			`${name}=; Max-Age=0; Path=/; Domain=.ctu-moalboal.online; HttpOnly; Secure; SameSite=Lax`
		);
		headers.append('set-cookie', `${name}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`);
	}
}

async function signOut(request: Request) {
	const signOutUrl = new URL('/api/auth/sign-out', request.url);
	const signOutResponse = await auth.handler(
		new Request(signOutUrl, { method: 'POST', headers: request.headers })
	);

	const headers = new Headers({ location: '/' });
	appendSetCookieHeaders(signOutResponse, headers);
	expireSharedAuthCookies(headers);

	return new Response(null, { status: 302, headers });
}

// Signing out changes state, so it is POST only (form posts get SvelteKit's CSRF origin check).
export const GET: RequestHandler = () => redirect(303, '/');
export const POST: RequestHandler = async ({ request }) => signOut(request);
