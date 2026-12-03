import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { multiSession } from 'better-auth/plugins';
import { env } from '$env/dynamic/private';
import { getRequestEvent } from '$app/server';
import { authDb } from '$lib/server/db/auth-db';
import * as authSchema from '$lib/server/db/auth.schema.mysql';

const origin =
	env.ORIGIN ||
	(import.meta.env.DEV
		? 'https://dev-angtagapub.ctu-moalboal.online'
		: 'https://angtagapub.ctu-moalboal.online');

const usesCtuDomain = origin.endsWith('.ctu-moalboal.online');

export const auth = betterAuth({
	baseURL: origin,
	secret: env.BETTER_AUTH_SECRET,
	database: drizzleAdapter(authDb, {
		provider: 'mysql',
		schema: {
			user: authSchema.user,
			session: authSchema.session,
			account: authSchema.account,
			verification: authSchema.verification
		}
	}),
	advanced: {
		ipAddress: { ipAddressHeaders: ['cf-connecting-ip', 'x-forwarded-for'] },
		crossSubDomainCookies: {
			enabled: import.meta.env.PROD || usesCtuDomain,
			domain: '.ctu-moalboal.online'
		},
		cookiePrefix: 'ctu'
	},
	trustedOrigins: [
		'https://ctu-moalboal.online',
		'https://accounts.ctu-moalboal.online',
		'https://accounting.ctu-moalboal.online',
		'https://hr.ctu-moalboal.online',
		'https://guidance.ctu-moalboal.online',
		'https://bac.ctu-moalboal.online',
		'https://doi.ctu-moalboal.online',
		'https://lab.ctu-moalboal.online',
		'https://angtagapub.ctu-moalboal.online',
		'https://dev-ctu-moalboal.ctu-moalboal.online',
		'https://dev-accounts.ctu-moalboal.online',
		'https://dev-accounting.ctu-moalboal.online',
		'https://dev-hr.ctu-moalboal.online',
		'https://dev-guidance.ctu-moalboal.online',
		'https://dev-bac.ctu-moalboal.online',
		'https://dev-doi.ctu-moalboal.online',
		'https://dev-lab.ctu-moalboal.online',
		'https://dev-angtagapub.ctu-moalboal.online'
	],
	session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
	plugins: [
		// Same as Accounts (MAXIMUM_SESSIONS there). Lets /account-switch list and switch the
		// accounts signed in on this browser, and makes /logout sign all of them out.
		multiSession({ maximumSessions: 5 }),
		sveltekitCookies(getRequestEvent) // must be last
	]
});

export type Auth = typeof auth;
