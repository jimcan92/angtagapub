import { error, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { comment, post, tip } from '$lib/server/db/schema';
import { gte, sql } from 'drizzle-orm';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		redirect(302, `/login?next=${encodeURIComponent(url.pathname)}`);
	}
	if (!locals.user.role) error(403, 'Editorial board membership required');

	// Sidebar badge counts (read-only).
	const now = new Date();
	const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
	const [[postCounts], [commentCounts], [tipCounts]] = await Promise.all([
		db
			.select({
				all: sql<number>`COUNT(*)`,
				pending: sql<number>`SUM(CASE WHEN ${post.status} = 'pending' THEN 1 ELSE 0 END)`,
				scheduled: sql<number>`SUM(CASE WHEN ${post.status} = 'published' AND ${post.publishedAt} > ${now} THEN 1 ELSE 0 END)`
			})
			.from(post),
		db
			.select({ week: sql<number>`COUNT(*)` })
			.from(comment)
			.where(gte(comment.createdAt, weekAgo)),
		db
			.select({ fresh: sql<number>`SUM(CASE WHEN ${tip.status} = 'new' THEN 1 ELSE 0 END)` })
			.from(tip)
	]);

	return {
		user: locals.user,
		role: locals.user.role,
		navCounts: {
			posts: Number(postCounts?.all ?? 0),
			pending: Number(postCounts?.pending ?? 0),
			scheduled: Number(postCounts?.scheduled ?? 0),
			commentsWeek: Number(commentCounts?.week ?? 0),
			newTips: Number(tipCounts?.fresh ?? 0)
		}
	};
};
