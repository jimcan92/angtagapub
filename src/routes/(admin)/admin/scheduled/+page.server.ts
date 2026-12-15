import { db } from '$lib/server/db';
import { post, category } from '$lib/server/db/schema';
import { requireEditor, requireMember } from '$lib/server/members';
import { unschedulePost } from '$lib/server/post';
import { and, asc, eq, gt } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireMember(locals);
	const now = new Date();
	const rows = await db
		.select({
			id: post.id,
			slug: post.slug,
			title: post.title,
			publishedAt: post.publishedAt,
			categoryName: category.name,
			categorySlug: category.slug
		})
		.from(post)
		.innerJoin(category, eq(post.categoryId, category.id))
		.where(and(eq(post.status, 'published'), gt(post.publishedAt, now)))
		.orderBy(asc(post.publishedAt));
	return { scheduled: rows };
};

export const actions: Actions = {
	unschedule: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const id = Number(fd.get('id'));
		if (!id) return fail(400, { error: 'Missing post id' });
		await unschedulePost(id);
		return { ok: true };
	}
};
