import { db } from '$lib/server/db';
import { tip } from '$lib/server/db/schema';
import { checkRate } from '$lib/server/rate-limit';
import { fail } from '@sveltejs/kit';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, getClientAddress }) => {
		const ip = request.headers.get('cf-connecting-ip') || getClientAddress();
		if (!checkRate(`tip:${ip}`, 5, 60 * 60 * 1000)) {
			return fail(429, { error: 'Too many tips from this address. Try again later.' });
		}
		const fd = await request.formData();
		const body = String(fd.get('body') ?? '').trim();
		if (!body) return fail(400, { error: 'Tell us what you saw.' });
		if (body.length > 8000) return fail(400, { error: 'Tip is too long (max 8000 chars).' });
		const isAnonymous = fd.get('isAnonymous') === 'on';
		const contactName = isAnonymous
			? null
			: String(fd.get('contactName') ?? '').trim() || null;
		const contactEmail = isAnonymous
			? null
			: String(fd.get('contactEmail') ?? '').trim() || null;
		await db.insert(tip).values({ body, contactName, contactEmail, isAnonymous });
		return { ok: true };
	}
};
