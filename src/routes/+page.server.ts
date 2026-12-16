import { db } from '$lib/server/db';
import { post, category, editorialMember } from '$lib/server/db/schema';
import { authDb } from '$lib/server/db/auth-db';
import { user as authUser } from '$lib/server/db/auth.schema.mysql';
import { and, desc, eq, inArray, lte } from 'drizzle-orm';
import { readMinutesFromHtml } from '$lib/desk';
import type { PageServerLoad } from './$types';

const cardFields = {
	id: post.id,
	slug: post.slug,
	title: post.title,
	subtitle: post.subtitle,
	excerpt: post.excerpt,
	body: post.body,
	authorId: post.authorId,
	authorDisplayName: editorialMember.displayName,
	coverImageUrl: post.coverImageUrl,
	publishedAt: post.publishedAt,
	categorySlug: category.slug,
	categoryName: category.name
};

export const load: PageServerLoad = async () => {
	const now = new Date();
	const isLive = and(eq(post.status, 'published'), lte(post.publishedAt, now));

	const featuredRows = await db
		.select({ ...cardFields, featuredRank: post.featuredRank })
		.from(post)
		.innerJoin(category, eq(post.categoryId, category.id))
		.leftJoin(editorialMember, eq(post.authorId, editorialMember.userId))
		.where(and(isLive, eq(post.isFeatured, true)))
		.orderBy(post.featuredRank)
		.limit(5);

	const latestRows = await db
		.select(cardFields)
		.from(post)
		.innerJoin(category, eq(post.categoryId, category.id))
		.leftJoin(editorialMember, eq(post.authorId, editorialMember.userId))
		.where(isLive)
		.orderBy(desc(post.publishedAt))
		.limit(12);

	const mostRead = await db
		.select({
			id: post.id,
			slug: post.slug,
			title: post.title,
			publishedAt: post.publishedAt,
			categorySlug: category.slug,
			categoryName: category.name
		})
		.from(post)
		.innerJoin(category, eq(post.categoryId, category.id))
		.where(isLive)
		.orderBy(desc(post.viewCount), desc(post.publishedAt))
		.limit(5);

	// Author names: editorial display name first, then the shared accounts name.
	const missing = Array.from(
		new Set(
			[...featuredRows, ...latestRows]
				.filter((r) => !r.authorDisplayName && r.authorId && r.authorId !== '__seed__')
				.map((r) => r.authorId)
		)
	);
	const users = missing.length
		? await authDb.query.user.findMany({ where: inArray(authUser.id, missing) })
		: [];
	const names = new Map(users.map((u) => [u.id, u.name]));

	const toCard = <T extends (typeof latestRows)[number]>(r: T) => {
		const { body, authorId, authorDisplayName, ...rest } = r;
		return {
			...rest,
			authorName: authorDisplayName || names.get(authorId) || 'Editorial Board',
			readMinutes: readMinutesFromHtml(body)
		};
	};

	return {
		featured: featuredRows.map(toCard),
		latest: latestRows.map(toCard),
		mostRead
	};
};
