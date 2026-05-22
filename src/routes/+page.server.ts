import { db } from '$lib/server/db';
import { post, category } from '$lib/server/db/schema';
import { and, desc, eq, lte } from 'drizzle-orm';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const now = new Date();
	const isLive = and(eq(post.status, 'published'), lte(post.publishedAt, now));

	const featured = await db
		.select({
			id: post.id,
			slug: post.slug,
			title: post.title,
			subtitle: post.subtitle,
			excerpt: post.excerpt,
			coverImageUrl: post.coverImageUrl,
			publishedAt: post.publishedAt,
			featuredRank: post.featuredRank,
			categorySlug: category.slug,
			categoryName: category.name
		})
		.from(post)
		.innerJoin(category, eq(post.categoryId, category.id))
		.where(and(isLive, eq(post.isFeatured, true)))
		.orderBy(post.featuredRank)
		.limit(5);

	const latest = await db
		.select({
			id: post.id,
			slug: post.slug,
			title: post.title,
			subtitle: post.subtitle,
			excerpt: post.excerpt,
			coverImageUrl: post.coverImageUrl,
			publishedAt: post.publishedAt,
			categorySlug: category.slug,
			categoryName: category.name
		})
		.from(post)
		.innerJoin(category, eq(post.categoryId, category.id))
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

	return { featured, latest, mostRead };
};
