import { db } from '$lib/server/db';
import { page } from '$lib/server/db/schema';
import { requireMember } from '$lib/server/members';
import { slugify, uniqueSlug } from '$lib/slug';
import { desc } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireMember(locals);
	const rows = await db.select().from(page).orderBy(desc(page.updatedAt));
	return { pages: rows };
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const { userId } = requireMember(locals);
		const fd = await request.formData();
		const title = String(fd.get('title') ?? '').trim();
		if (!title) return fail(400, { error: 'Title is required' });
		const slugInput = String(fd.get('slug') ?? '').trim();
		const baseSlug = slugify(slugInput || title) || 'page';
		const taken = await db.select({ slug: page.slug }).from(page);
		const finalSlug = uniqueSlug(baseSlug, taken.map((r) => r.slug));
		const [res] = await db
			.insert(page)
			.values({
				slug: finalSlug,
				title,
				body: '',
				status: 'draft',
				updatedBy: userId
			})
			.$returningId();
		if (!res?.id) return fail(500, { error: 'Could not create page' });
		redirect(303, `/admin/pages/${res.id}`);
	}
};
