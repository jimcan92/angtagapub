import { db } from '$lib/server/db';
import { category, post } from '$lib/server/db/schema';
import { requireMember } from '$lib/server/members';
import { sanitizeHtml } from '$lib/server/sanitize-html';
import { slugify, uniqueSlug } from '$lib/slug';
import { recordRevision } from '$lib/server/revisions';
import { setPostTags, tagSuggestions } from '$lib/server/tags';
import { asc, eq } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireMember(locals);
	const categories = await db
		.select({ id: category.id, name: category.name, slug: category.slug })
		.from(category)
		.orderBy(asc(category.sortOrder));
	return { categories, tagSuggestions: await tagSuggestions() };
};

export const actions: Actions = {
	save: async ({ request, locals }) => {
		const { userId } = requireMember(locals);
		const fd = await request.formData();
		const title = String(fd.get('title') ?? '').trim();
		const categoryIdRaw = String(fd.get('categoryId') ?? '').trim();
		if (!title) return fail(400, { error: 'Title is required' });
		const categoryId = Number(categoryIdRaw);
		if (!categoryId) return fail(400, { error: 'Choose a desk' });

		const slugInput = String(fd.get('slug') ?? '').trim();
		const baseSlug = slugify(slugInput || title) || 'untitled';
		const taken = await db.select({ slug: post.slug }).from(post);
		const finalSlug = uniqueSlug(
			baseSlug,
			taken.map((r) => r.slug)
		);

		const subtitle = String(fd.get('subtitle') ?? '').trim() || null;
		const excerpt = String(fd.get('excerpt') ?? '').trim() || null;
		const coverImageUrl = String(fd.get('coverImageUrl') ?? '').trim() || null;
		const body = sanitizeHtml(String(fd.get('body') ?? ''));

		// Post, its tags and the first history entry land together.
		const res = await db.transaction(async (tx) => {
			const [inserted] = await tx
				.insert(post)
				.values({
					slug: finalSlug,
					title,
					subtitle,
					excerpt,
					body,
					coverImageUrl,
					categoryId,
					authorId: userId,
					status: 'draft'
				})
				.$returningId();
			if (!inserted?.id) return inserted;
			await setPostTags(tx, inserted.id, fd.getAll('tags'));
			await recordRevision(tx, inserted.id, userId, 'create');
			return inserted;
		});

		if (!res?.id) return fail(500, { error: 'Could not create post' });

		// Verify it landed (defensive against returningId edge cases)
		const created = await db.query.post.findFirst({ where: eq(post.id, res.id) });
		if (!created) return fail(500, { error: 'Post creation race' });

		redirect(303, `/admin/posts/${res.id}`);
	}
};
