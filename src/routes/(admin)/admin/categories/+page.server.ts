import { db } from '$lib/server/db';
import { category, post } from '$lib/server/db/schema';
import { requireEditor } from '$lib/server/members';
import { slugify, uniqueSlug } from '$lib/slug';
import { asc, eq, sql } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireEditor(locals);
	const rows = await db
		.select({
			id: category.id,
			slug: category.slug,
			name: category.name,
			nameEnglish: category.nameEnglish,
			description: category.description,
			sortOrder: category.sortOrder,
			postCount: sql<number>`(SELECT COUNT(*) FROM ${post} WHERE ${post.categoryId} = ${category.id})`
		})
		.from(category)
		.orderBy(asc(category.sortOrder), asc(category.name));
	return { categories: rows.map((r) => ({ ...r, postCount: Number(r.postCount ?? 0) })) };
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const name = String(fd.get('name') ?? '').trim();
		if (!name) return fail(400, { error: 'Name is required' });
		const nameEnglish = String(fd.get('nameEnglish') ?? '').trim() || null;
		const description = String(fd.get('description') ?? '').trim() || null;
		const slugInput = String(fd.get('slug') ?? '').trim();
		const baseSlug = slugify(slugInput || name) || 'desk';
		const taken = await db.select({ slug: category.slug }).from(category);
		const finalSlug = uniqueSlug(baseSlug, taken.map((r) => r.slug));
		const [maxRow] = await db
			.select({ max: sql<number>`COALESCE(MAX(${category.sortOrder}), 0)` })
			.from(category);
		const sortOrder = Number(maxRow?.max ?? 0) + 1;
		await db.insert(category).values({ slug: finalSlug, name, nameEnglish, description, sortOrder });
		return { ok: true };
	},
	update: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const id = Number(fd.get('id'));
		if (!id) return fail(400, { error: 'Missing id' });
		const name = String(fd.get('name') ?? '').trim();
		if (!name) return fail(400, { error: 'Name is required' });
		const nameEnglish = String(fd.get('nameEnglish') ?? '').trim() || null;
		const description = String(fd.get('description') ?? '').trim() || null;
		const slugInput = String(fd.get('slug') ?? '').trim();
		const baseSlug = slugify(slugInput || name) || 'desk';
		const others = await db
			.select({ id: category.id, slug: category.slug })
			.from(category);
		const finalSlug = uniqueSlug(
			baseSlug,
			others.filter((r) => r.id !== id).map((r) => r.slug)
		);
		await db
			.update(category)
			.set({ slug: finalSlug, name, nameEnglish, description })
			.where(eq(category.id, id));
		return { ok: true };
	},
	move: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const id = Number(fd.get('id'));
		const dir = String(fd.get('dir') ?? '');
		if (!id || (dir !== 'up' && dir !== 'down')) return fail(400, { error: 'Bad input' });
		const all = await db
			.select({ id: category.id, sortOrder: category.sortOrder })
			.from(category)
			.orderBy(asc(category.sortOrder), asc(category.id));
		const idx = all.findIndex((r) => r.id === id);
		const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
		if (idx < 0 || swapIdx < 0 || swapIdx >= all.length) return { ok: true };
		const a = all[idx];
		const b = all[swapIdx];
		await db.update(category).set({ sortOrder: b.sortOrder }).where(eq(category.id, a.id));
		await db.update(category).set({ sortOrder: a.sortOrder }).where(eq(category.id, b.id));
		return { ok: true };
	},
	delete: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const id = Number(fd.get('id'));
		if (!id) return fail(400, { error: 'Missing id' });
		const [{ count }] = await db
			.select({ count: sql<number>`COUNT(*)` })
			.from(post)
			.where(eq(post.categoryId, id));
		if (Number(count) > 0) return fail(400, { error: `Cannot delete — ${count} posts use this desk.` });
		await db.delete(category).where(eq(category.id, id));
		return { ok: true };
	}
};
