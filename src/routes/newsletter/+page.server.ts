import { db } from '$lib/server/db';
import { newsletterSubscriber } from '$lib/server/db/schema';
import { checkRate } from '$lib/server/rate-limit';
import { normalizeEmail } from '$lib/newsletter';
import { eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, getClientAddress }) => {
		// Same client-IP rule as the tip line.
		const ip = request.headers.get('cf-connecting-ip') || getClientAddress();
		if (!checkRate(`newsletter:${ip}`, 5, 60 * 60 * 1000)) {
			return fail(429, { error: 'Too many sign-ups from this address. Try again later.' });
		}
		const fd = await request.formData();
		const email = normalizeEmail(fd.get('email'));
		if (!email) return fail(400, { error: 'Enter a valid email address.' });

		const existing = await db.query.newsletterSubscriber.findFirst({
			where: eq(newsletterSubscriber.email, email)
		});
		if (existing) {
			if (existing.unsubscribedAt) {
				await db
					.update(newsletterSubscriber)
					.set({ unsubscribedAt: null })
					.where(eq(newsletterSubscriber.id, existing.id));
				return { ok: true, message: "Welcome back. You're subscribed again." };
			}
			return { ok: true, message: "You're already on the list. Thanks!" };
		}
		// A parallel duplicate hits the unique key; treat it as already subscribed.
		await db
			.insert(newsletterSubscriber)
			.values({ email })
			.onDuplicateKeyUpdate({ set: { email } });
		return { ok: true, message: "You're subscribed. Thanks for reading Ang Taga." };
	}
};
