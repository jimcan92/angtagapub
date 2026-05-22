import { db } from '$lib/server/db';
import { post, category } from '$lib/server/db/schema';
import { authDb } from '$lib/server/db/auth-db';
import { user as authUser } from '$lib/server/db/auth.schema.mysql';
import { requireEditor } from '$lib/server/members';
import { publishPost, rejectPost } from '$lib/server/post';
import { desc, eq, inArray } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireEditor(locals);

	const rows = await db
		.select({
			id: post.id,
			slug: post.slug,
			title: post.title,
			excerpt: post.excerpt,
			authorId: post.authorId,
			updatedAt: post.updatedAt,
			categoryName: category.name,
			categorySlug: category.slug
		})
		.from(post)
		.innerJoin(category, eq(post.categoryId, category.id))
		.where(eq(post.status, 'pending'))
		.orderBy(desc(post.updatedAt));

	const authorIds = Array.from(new Set(rows.map((r) => r.authorId).filter(Boolean)));
	const authors = authorIds.length
		? await authDb.query.user.findMany({ where: inArray(authUser.id, authorIds) })
		: [];
	const authorMap = new Map(authors.map((u) => [u.id, u.name]));

	return {
		queue: rows.map((r) => ({ ...r, authorName: authorMap.get(r.authorId) ?? 'Editorial Board' }))
	};
};

export const actions: Actions = {
	approve: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const id = Number(fd.get('id'));
		if (!id) return fail(400, { error: 'Missing post id' });
		await publishPost(id);
		return { ok: true };
	},
	reject: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const id = Number(fd.get('id'));
		if (!id) return fail(400, { error: 'Missing post id' });
		await rejectPost(id);
		return { ok: true };
	}
};
