import { db } from '$lib/server/db';
import { comment, post, category } from '$lib/server/db/schema';
import { authDb } from '$lib/server/db/auth-db';
import { user as authUser } from '$lib/server/db/auth.schema.mysql';
import { requireEditor } from '$lib/server/members';
import { desc, eq, inArray } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireEditor(locals);
	const rows = await db
		.select({
			id: comment.id,
			body: comment.body,
			status: comment.status,
			createdAt: comment.createdAt,
			authorId: comment.authorId,
			postId: comment.postId,
			postTitle: post.title,
			postSlug: post.slug,
			categorySlug: category.slug
		})
		.from(comment)
		.innerJoin(post, eq(comment.postId, post.id))
		.innerJoin(category, eq(post.categoryId, category.id))
		.orderBy(desc(comment.createdAt))
		.limit(200);

	const authorIds = Array.from(new Set(rows.map((r) => r.authorId).filter(Boolean)));
	const authors = authorIds.length
		? await authDb.query.user.findMany({ where: inArray(authUser.id, authorIds) })
		: [];
	const authorMap = new Map(authors.map((u) => [u.id, u.name]));
	return {
		comments: rows.map((r) => ({ ...r, authorName: authorMap.get(r.authorId) ?? 'Anonymous' }))
	};
};

export const actions: Actions = {
	hide: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const id = Number(fd.get('id'));
		if (!id) return fail(400, { error: 'Missing id' });
		await db.update(comment).set({ status: 'hidden' }).where(eq(comment.id, id));
		return { ok: true };
	},
	approve: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const id = Number(fd.get('id'));
		if (!id) return fail(400, { error: 'Missing id' });
		await db.update(comment).set({ status: 'approved' }).where(eq(comment.id, id));
		return { ok: true };
	},
	delete: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const id = Number(fd.get('id'));
		if (!id) return fail(400, { error: 'Missing id' });
		await db.delete(comment).where(eq(comment.id, id));
		return { ok: true };
	}
};
