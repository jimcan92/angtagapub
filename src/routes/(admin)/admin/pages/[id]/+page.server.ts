import { db } from '$lib/server/db';
import { page } from '$lib/server/db/schema';
import { requireMember, requireEditor } from '$lib/server/members';
import { sanitizeHtml } from '$lib/server/sanitize-html';
import { slugify, uniqueSlug } from '$lib/slug';
import { eq, ne } from 'drizzle-orm';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
	requireMember(locals);
	const id = Number(params.id);
	if (!Number.isFinite(id)) error(400, 'Invalid page id');
	const row = await db.query.page.findFirst({ where: eq(page.id, id) });
	if (!row) error(404, 'Page not found');
	return { page: row };
};

async function applyEdits(id: number, fd: FormData) {
	const title = String(fd.get('title') ?? '').trim();
	if (!title) return { ok: false as const, error: 'Title is required' };
	const slugInput = String(fd.get('slug') ?? '').trim();
	const baseSlug = slugify(slugInput || title) || 'page';
	const others = await db.select({ slug: page.slug }).from(page).where(ne(page.id, id));
	const finalSlug = uniqueSlug(baseSlug, others.map((r) => r.slug));
	const body = sanitizeHtml(String(fd.get('body') ?? ''));
	await db
		.update(page)
		.set({ title, slug: finalSlug, body })
		.where(eq(page.id, id));
	return { ok: true as const };
}

export const actions: Actions = {
	save: async ({ params, request, locals }) => {
		const { userId } = requireMember(locals);
		const id = Number(params.id);
		const current = await db.query.page.findFirst({ where: eq(page.id, id) });
		if (!current) error(404, 'Page not found');
		// A live page can only be changed by an editor.
		if (current.status === 'published') requireEditor(locals);
		const fd = await request.formData();
		const res = await applyEdits(id, fd);
		if (!res.ok) return fail(400, { error: res.error });
		await db.update(page).set({ updatedBy: userId }).where(eq(page.id, id));
		return { saved: true };
	},
	publish: async ({ params, request, locals }) => {
		const { userId } = requireEditor(locals);
		const id = Number(params.id);
		const fd = await request.formData();
		const res = await applyEdits(id, fd);
		if (!res.ok) return fail(400, { error: res.error });
		await db.update(page).set({ status: 'published', updatedBy: userId }).where(eq(page.id, id));
		return { saved: true, status: 'published' };
	},
	unpublish: async ({ params, locals }) => {
		requireEditor(locals);
		const id = Number(params.id);
		await db.update(page).set({ status: 'draft' }).where(eq(page.id, id));
		return { saved: true, status: 'draft' };
	},
	delete: async ({ params, locals }) => {
		requireEditor(locals);
		const id = Number(params.id);
		await db.delete(page).where(eq(page.id, id));
		redirect(303, '/admin/pages');
	}
};
