import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { db } from '$lib/server/db';
import { media } from '$lib/server/db/schema';
import { requireMember } from '$lib/server/members';
import { saveUpload } from '$lib/server/upload';
import { desc, eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireMember(locals);
	const rows = await db.select().from(media).orderBy(desc(media.createdAt)).limit(120);
	return { media: rows };
};

export const actions: Actions = {
	upload: async ({ request, locals }) => {
		const { userId } = requireMember(locals);
		const fd = await request.formData();
		const file = fd.get('file');
		if (!(file instanceof File)) return fail(400, { error: 'No file provided' });
		await saveUpload(file, userId);
		return { ok: true };
	},
	delete: async ({ request, locals }) => {
		const { userId, role } = requireMember(locals);
		const fd = await request.formData();
		const id = Number(fd.get('id'));
		if (!id) return fail(400, { error: 'Missing id' });
		const row = await db.query.media.findFirst({ where: eq(media.id, id) });
		if (!row) return fail(404, { error: 'Not found' });
		if (role !== 'editor' && row.uploadedBy !== userId) {
			return fail(403, { error: 'Only the uploader or an editor can delete this file' });
		}
		if (row.url.startsWith('/uploads/')) {
			const rel = row.url.replace(/^\/+/, '');
			const abs = path.join(process.cwd(), 'static', rel);
			await unlink(abs).catch(() => undefined);
		}
		await db.delete(media).where(eq(media.id, id));
		return { ok: true };
	}
};
