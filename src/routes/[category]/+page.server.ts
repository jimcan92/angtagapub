import { db } from '$lib/server/db';
import { post, category } from '$lib/server/db/schema';
import { and, desc, eq, lte } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const cat = await db.query.category.findFirst({
		where: eq(category.slug, params.category)
	});
	if (!cat) error(404, 'Section not found');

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

	return { category: cat, posts };
};
