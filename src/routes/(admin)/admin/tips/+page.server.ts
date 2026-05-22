import { db } from '$lib/server/db';
import { tip } from '$lib/server/db/schema';
import { requireEditor } from '$lib/server/members';
import { desc, eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireEditor(locals);
	const rows = await db.select().from(tip).orderBy(desc(tip.createdAt)).limit(200);
	return { tips: rows };
};

export const actions: Actions = {
	setStatus: async ({ request, locals }) => {
		const { userId } = requireEditor(locals);
		const fd = await request.formData();
		const id = Number(fd.get('id'));
		const status = String(fd.get('status') ?? '');
		if (!id) return fail(400, { error: 'Missing id' });
		if (!['new', 'reviewing', 'archived'].includes(status)) {
			return fail(400, { error: 'Invalid status' });
		}
		await db
			.update(tip)
			.set({
				status: status as 'new' | 'reviewing' | 'archived',
				handledBy: status === 'new' ? null : userId,
				handledAt: status === 'new' ? null : new Date()
			})
			.where(eq(tip.id, id));
		return { ok: true };
	},
	delete: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const id = Number(fd.get('id'));
		if (!id) return fail(400, { error: 'Missing id' });
		await db.delete(tip).where(eq(tip.id, id));
		return { ok: true };
	}
};
