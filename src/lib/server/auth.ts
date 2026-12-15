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
		'https://sis.ctu-moalboal.online',
		'https://helpdesk.ctu-moalboal.online',
		'https://resext.ctu-moalboal.online',
		'https://registrar.ctu-moalboal.online',
		'https://doctrack.ctu-moalboal.online',
		'https://facilities.ctu-moalboal.online',
		'https://supply.ctu-moalboal.online',
		'https://library.ctu-moalboal.online',
		'https://clinic.ctu-moalboal.online',
		'https://scholarship.ctu-moalboal.online',
		'https://qa.ctu-moalboal.online',
		'https://alumni.ctu-moalboal.online',
		'https://events.ctu-moalboal.online',
		'https://vehicle.ctu-moalboal.online',
		'https://clearance.ctu-moalboal.online',
		'https://angtagapub.ctu-moalboal.online',
		'https://dev-ctu-moalboal.ctu-moalboal.online',
		'https://dev-accounting.ctu-moalboal.online',
		'https://dev-hr.ctu-moalboal.online',
		'https://dev-guidance.ctu-moalboal.online',
		'https://dev-bac.ctu-moalboal.online',
		'https://dev-doi.ctu-moalboal.online',
		'https://dev-lab.ctu-moalboal.online',
		'https://dev-sis.ctu-moalboal.online',
		'https://dev-helpdesk.ctu-moalboal.online',
		'https://dev-resext.ctu-moalboal.online',
		'https://dev-registrar.ctu-moalboal.online',
		'https://dev-doctrack.ctu-moalboal.online',
		'https://dev-facilities.ctu-moalboal.online',
		'https://dev-supply.ctu-moalboal.online',
		'https://dev-library.ctu-moalboal.online',
		'https://dev-clinic.ctu-moalboal.online',
		'https://dev-scholarship.ctu-moalboal.online',
		'https://dev-qa.ctu-moalboal.online',
		'https://dev-alumni.ctu-moalboal.online',
		'https://dev-events.ctu-moalboal.online',
		'https://dev-vehicle.ctu-moalboal.online',
		'https://dev-clearance.ctu-moalboal.online',
		'https://dev-angtagapub.ctu-moalboal.online'
	],
	session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
	// This app never serves Better Auth's HTTP API (hooks.server.ts 404s all of /api/auth/*).
	// Second layer: account-changing routes stay off even if that block is ever loosened.
	// `/sign-out` is not listed because /logout calls it through auth.handler.
	disabledPaths: [
		'/sign-up/email',
		'/sign-in/email',
		'/sign-in/social',
		'/update-user',
		'/change-email',
		'/change-password',
		'/delete-user',
		'/delete-user/callback',
		'/link-social',
		'/unlink-account',
		'/request-password-reset',
		'/reset-password',
		'/send-verification-email',
		'/verify-email',
		'/verify-password',
		'/update-session',
		'/revoke-session',
		'/revoke-sessions',
		'/revoke-other-sessions',
		'/refresh-token',
		'/get-access-token',
		'/account-info',
		'/list-accounts',
		'/list-sessions'
	],
	plugins: [
		// Same as Accounts (MAXIMUM_SESSIONS there). Lets /account-switch list and switch the
		// accounts signed in on this browser, and makes /logout sign all of them out.
		multiSession({ maximumSessions: 5 }),
		sveltekitCookies(getRequestEvent) // must be last
	]
});

export type Auth = typeof auth;
