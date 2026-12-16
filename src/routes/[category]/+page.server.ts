import { db } from '$lib/server/db';
import { post, category, editorialMember } from '$lib/server/db/schema';
import { authDb } from '$lib/server/db/auth-db';
import { user as authUser } from '$lib/server/db/auth.schema.mysql';
import { and, desc, eq, inArray, lte, sql } from 'drizzle-orm';
import { LEGACY_DESK_SLUGS } from '$lib/desk';
import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const cat = await db.query.category.findFirst({
		where: eq(category.slug, params.category)
	});
	if (!cat) {
		const renamed = LEGACY_DESK_SLUGS[params.category];
		if (renamed) redirect(301, `/${renamed}`);
		error(404, 'Section not found');
	}

	const posts = await db
		.select({
			id: post.id,
			slug: post.slug,
			title: post.title,
			subtitle: post.subtitle,
			excerpt: post.excerpt,
			coverImageUrl: post.coverImageUrl,
			publishedAt: post.publishedAt
		})
		.from(post)
		.where(
			and(
				eq(post.categoryId, cat.id),
				eq(post.status, 'published'),
				lte(post.publishedAt, new Date())
			)
		)
		.orderBy(desc(post.publishedAt))
		.limit(40);

	// Desk contributors: editorial members with the most live posts in this desk.
	const topAuthors = await db
		.select({
			userId: post.authorId,
			role: editorialMember.role,
			displayName: editorialMember.displayName,
			postCount: sql<number>`COUNT(*)`
		})
		.from(post)
		.innerJoin(editorialMember, eq(post.authorId, editorialMember.userId))
		.where(
			and(
				eq(post.categoryId, cat.id),
				eq(post.status, 'published'),
				lte(post.publishedAt, new Date())
			)
		)
		.groupBy(post.authorId, editorialMember.role, editorialMember.displayName)
		.orderBy(desc(sql`COUNT(*)`))
		.limit(3);

	const missingNames = topAuthors.filter((a) => !a.displayName).map((a) => a.userId);
	const users = missingNames.length
		? await authDb.query.user.findMany({ where: inArray(authUser.id, missingNames) })
		: [];
	const userNames = new Map(users.map((u) => [u.id, u.name]));

	const contributors = topAuthors
		.map((a) => ({
			userId: a.userId,
			name: a.displayName || userNames.get(a.userId) || '',
			role: a.role === 'editor' ? 'Editor' : 'Writer'
		}))
		.filter((a) => a.name);

	return { category: cat, posts, contributors };
};
