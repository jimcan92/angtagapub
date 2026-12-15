import { db } from '$lib/server/db';
import { page } from '$lib/server/db/schema';
import { sanitizeHtml } from '$lib/server/sanitize-html';
import { and, eq } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const row = await db.query.page.findFirst({
		where: and(eq(page.slug, params.slug), eq(page.status, 'published'))
	});
	if (!row) error(404, 'Page not found');
	// Rendered with {@html}: sanitise on the way out so rows saved before the sanitizer are covered.
	return { page: { ...row, body: sanitizeHtml(row.body) } };
};
