import { db } from '$lib/server/db';
import { post, comment, editorialMember, category } from '$lib/server/db/schema';
import { and, desc, eq, sql } from 'drizzle-orm';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { user } = await parent();

	const [counts] = await db
		.select({
			drafts: sql<number>`SUM(CASE WHEN ${post.status} = 'draft' THEN 1 ELSE 0 END)`,
			pending: sql<number>`SUM(CASE WHEN ${post.status} = 'pending' THEN 1 ELSE 0 END)`,
			published: sql<number>`SUM(CASE WHEN ${post.status} = 'published' THEN 1 ELSE 0 END)`,
			archived: sql<number>`SUM(CASE WHEN ${post.status} = 'archived' THEN 1 ELSE 0 END)`,
			totalReads: sql<number>`COALESCE(SUM(${post.viewCount}), 0)`
		})
		.from(post);

	const myDrafts = await db
		.select({ id: post.id, title: post.title, status: post.status, updatedAt: post.updatedAt })
		.from(post)
		.where(and(eq(post.authorId, user.id)))
		.orderBy(desc(post.updatedAt))
		.limit(5);

	const recentComments = await db
		.select({ id: comment.id, body: comment.body, createdAt: comment.createdAt })
		.from(comment)
		.orderBy(desc(comment.createdAt))
		.limit(5);

	const reviewQueue = await db
		.select({
			id: post.id,
			title: post.title,
			updatedAt: post.updatedAt,
			categoryName: category.name
		})
		.from(post)
		.innerJoin(category, eq(post.categoryId, category.id))
		.where(eq(post.status, 'pending'))
		.orderBy(desc(post.updatedAt))
		.limit(6);

	const topPosts = await db
		.select({
			id: post.id,
			slug: post.slug,
			title: post.title,
			viewCount: post.viewCount,
			categoryName: category.name
		})
		.from(post)
		.innerJoin(category, eq(post.categoryId, category.id))
		.where(eq(post.status, 'published'))
		.orderBy(desc(post.viewCount))
		.limit(5);

	const upcoming = await db
		.select({
			id: post.id,
			title: post.title,
			updatedAt: post.updatedAt,
			categoryName: category.name
		})
		.from(post)
		.innerJoin(category, eq(post.categoryId, category.id))
		.where(eq(post.status, 'draft'))
		.orderBy(desc(post.updatedAt))
		.limit(5);

	const members = await db.select().from(editorialMember);

	return {
		counts: {
			drafts: Number(counts?.drafts ?? 0),
			pending: Number(counts?.pending ?? 0),
			published: Number(counts?.published ?? 0),
			archived: Number(counts?.archived ?? 0),
			totalReads: Number(counts?.totalReads ?? 0)
		},
		myDrafts,
		recentComments,
		reviewQueue,
		topPosts,
		upcoming,
		members
	};
};
