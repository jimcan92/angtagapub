import { db } from '$lib/server/db';
import { siteSetting } from '$lib/server/db/schema';
import { requireEditor } from '$lib/server/members';
import { loadSettings } from '$lib/server/settings';
import { sql } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const FIELDS = ['tagline', 'weather', 'liveLabel', 'volumeStartYear'] as const;

export const load: PageServerLoad = async ({ locals }) => {
	requireEditor(locals);
	const settings = await loadSettings();
	return { settings };
};

export const actions: Actions = {
	save: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		for (const key of FIELDS) {
			const value = String(fd.get(key) ?? '');
			if (value.length > 500) return fail(400, { error: `Value for ${key} is too long` });
			await db
				.insert(siteSetting)
				.values({ key, value })
				.onDuplicateKeyUpdate({ set: { value: sql`VALUES(value)` } });
		}
		return { ok: true };
	}
};
