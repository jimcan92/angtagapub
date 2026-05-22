import { db } from '$lib/server/db';
import { post, category, type PostStatus } from '$lib/server/db/schema';
import { authDb } from '$lib/server/db/auth-db';
import { user as authUser } from '$lib/server/db/auth.schema.mysql';
import { desc, eq, inArray, sql } from 'drizzle-orm';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const rows = await db
		.select({
			id: post.id,
			slug: post.slug,
			title: post.title,
			status: post.status,
			authorId: post.authorId,
			updatedAt: post.updatedAt,
			publishedAt: post.publishedAt,
			viewCount: post.viewCount,
			categoryId: post.categoryId,
			categorySlug: category.slug,
			categoryName: category.name
		})
		.from(post)
		.innerJoin(category, eq(post.categoryId, category.id))
		.orderBy(desc(post.updatedAt))
		.limit(50);

	const [counts] = await db
		.select({
			all: sql<number>`COUNT(*)`,
			drafts: sql<number>`SUM(CASE WHEN ${post.status} = 'draft' THEN 1 ELSE 0 END)`,
			pending: sql<number>`SUM(CASE WHEN ${post.status} = 'pending' THEN 1 ELSE 0 END)`,
			published: sql<number>`SUM(CASE WHEN ${post.status} = 'published' THEN 1 ELSE 0 END)`,
			archived: sql<number>`SUM(CASE WHEN ${post.status} = 'archived' THEN 1 ELSE 0 END)`
		})
		.from(post);

	const authorIds = Array.from(new Set(rows.map((r) => r.authorId).filter(Boolean)));
	const authors = authorIds.length
		? await authDb.query.user.findMany({ where: inArray(authUser.id, authorIds) })
		: [];
	const authorMap = new Map(authors.map((u) => [u.id, u.name]));

	const posts = rows.map((r) => ({
		...r,
		authorName: authorMap.get(r.authorId) ?? 'Editorial Board'
	}));

	return {
		posts,
		counts: {
			all: Number(counts?.all ?? 0),
			drafts: Number(counts?.drafts ?? 0),
			pending: Number(counts?.pending ?? 0),
			published: Number(counts?.published ?? 0),
			archived: Number(counts?.archived ?? 0)
		}
	};
};
