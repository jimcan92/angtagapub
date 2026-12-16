import { db } from '$lib/server/db';
import { category, editorialMember, post, postTag, tag } from '$lib/server/db/schema';
import { authDb } from '$lib/server/db/auth-db';
import { user as authUser } from '$lib/server/db/auth.schema.mysql';
import { tagsForPosts } from '$lib/server/tags';
import { readMinutesFromHtml } from '$lib/desk';
import { containsPattern, normalizeQuery } from '$lib/search-query';
import { and, desc, eq, inArray, lte, or, sql, type SQL } from 'drizzle-orm';
import type { AnyMySqlColumn } from 'drizzle-orm/mysql-core';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 10;

/** `col LIKE pattern ESCAPE '!'`, parameterized; pattern comes from containsPattern(). */
function likeEsc(col: AnyMySqlColumn, pattern: string): SQL {
	return sql`${col} LIKE ${pattern} ESCAPE '!'`;
}

export const load: PageServerLoad = async ({ url }) => {
	const raw = url.searchParams.get('q') ?? '';
	const q = normalizeQuery(raw);
	const tooShort = raw.trim().length > 0 && !q;

	if (!q) {
		return {
			q: raw.trim().slice(0, 100),
			tooShort,
			results: [],
			total: 0,
			currentPage: 1,
			pageCount: 1
		};
	}

	const pattern = containsPattern(q);
	const tagMatch = db
		.select({ id: postTag.postId })
		.from(postTag)
		.innerJoin(tag, eq(postTag.tagId, tag.id))
		.where(likeEsc(tag.name, pattern));

	const where = and(
		eq(post.status, 'published'),
		lte(post.publishedAt, new Date()),
		or(
			likeEsc(post.title, pattern),
			likeEsc(post.subtitle, pattern),
			likeEsc(post.excerpt, pattern),
			likeEsc(post.body, pattern),
			inArray(post.id, tagMatch)
		)
	);

	const [countRow] = await db
		.select({ n: sql<number>`COUNT(*)` })
		.from(post)
		.where(where);
	const total = Number(countRow?.n ?? 0);
	const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
	const rawPage = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
	const currentPage = Math.min(Math.max(1, Number.isFinite(rawPage) ? rawPage : 1), pageCount);

	// Relevance-ish: title hits first, then dek/excerpt, then body or tag; newest first within.
	const rank = sql`CASE
		WHEN ${likeEsc(post.title, pattern)} THEN 0
		WHEN ${likeEsc(post.subtitle, pattern)} OR ${likeEsc(post.excerpt, pattern)} THEN 1
		ELSE 2 END`;

	const rows = total
		? await db
				.select({
					id: post.id,
					slug: post.slug,
					title: post.title,
					subtitle: post.subtitle,
					excerpt: post.excerpt,
					body: post.body,
					coverImageUrl: post.coverImageUrl,
					publishedAt: post.publishedAt,
					viewCount: post.viewCount,
					authorId: post.authorId,
					authorDisplayName: editorialMember.displayName,
					categorySlug: category.slug,
					categoryName: category.name
				})
				.from(post)
				.innerJoin(category, eq(post.categoryId, category.id))
				.leftJoin(editorialMember, eq(post.authorId, editorialMember.userId))
				.where(where)
				.orderBy(rank, desc(post.publishedAt), desc(post.id))
				.limit(PAGE_SIZE)
				.offset((currentPage - 1) * PAGE_SIZE)
		: [];

	// Same byline rule as the desk lists: editorial display name, then account name.
	const missing = Array.from(
		new Set(
			rows
				.filter((r) => !r.authorDisplayName && r.authorId && r.authorId !== '__seed__')
				.map((r) => r.authorId)
		)
	);
	const users = missing.length
		? await authDb.query.user.findMany({ where: inArray(authUser.id, missing) })
		: [];
	const names = new Map(users.map((u) => [u.id, u.name]));
	const tagMap = await tagsForPosts(rows.map((r) => r.id));

	const results = rows.map(({ body, authorId, authorDisplayName, ...r }) => ({
		...r,
		authorName: authorDisplayName || names.get(authorId) || 'Editorial Board',
		readMinutes: readMinutesFromHtml(body),
		tags: tagMap.get(r.id) ?? []
	}));

	return { q, tooShort: false, results, total, currentPage, pageCount };
};
