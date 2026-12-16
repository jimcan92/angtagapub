import { db } from '$lib/server/db';
import { post, category, editorialMember, postTag, tag } from '$lib/server/db/schema';
import { authDb } from '$lib/server/db/auth-db';
import { user as authUser } from '$lib/server/db/auth.schema.mysql';
import { and, asc, desc, eq, inArray, lte, sql } from 'drizzle-orm';
import { LEGACY_DESK_SLUGS, readMinutesFromHtml } from '$lib/desk';
import { tagsForPosts } from '$lib/server/tags';
import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 10;

export const load: PageServerLoad = async ({ params, url }) => {
	const cat = await db.query.category.findFirst({
		where: eq(category.slug, params.category)
	});
	if (!cat) {
		const renamed = LEGACY_DESK_SLUGS[params.category];
		if (renamed) redirect(301, `/${renamed}`);
		error(404, 'Section not found');
	}

	const deskLive = and(
		eq(post.categoryId, cat.id),
		eq(post.status, 'published'),
		lte(post.publishedAt, new Date())
	);

	// Topics row: tags on live stories in this desk, most used first.
	const topicRows = await db
		.select({ slug: tag.slug, name: tag.name, n: sql<number>`COUNT(*)` })
		.from(postTag)
		.innerJoin(tag, eq(postTag.tagId, tag.id))
		.innerJoin(post, eq(postTag.postId, post.id))
		.where(deskLive)
		.groupBy(tag.id, tag.slug, tag.name)
		.orderBy(desc(sql`COUNT(*)`), asc(tag.name))
		.limit(10);
	const topics = topicRows.map((t) => ({ slug: t.slug, name: t.name }));

	// ?tag=slug narrows the list to one topic (unknown tags are ignored).
	const tagParam = (url.searchParams.get('tag') ?? '').trim().slice(0, 64);
	const activeTag = tagParam
		? ((await db.query.tag.findFirst({ where: eq(tag.slug, tagParam) })) ?? null)
		: null;
	const live = activeTag
		? and(
				deskLive,
				inArray(
					post.id,
					db.select({ id: postTag.postId }).from(postTag).where(eq(postTag.tagId, activeTag.id))
				)
			)
		: deskLive;

	// Desk position for the "Desk · 0N of 0M" kicker, in nav (sortOrder) order.
	const desks = await db
		.select({ id: category.id })
		.from(category)
		.orderBy(asc(category.sortOrder));
	const deskIndex = desks.findIndex((d) => d.id === cat.id) + 1;
	const deskTotal = desks.length;

	const [countRow] = await db
		.select({ n: sql<number>`COUNT(*)` })
		.from(post)
		.where(live);
	const total = Number(countRow?.n ?? 0);

	const sort = url.searchParams.get('sort') === 'popular' ? 'popular' : 'latest';
	const order =
		sort === 'popular'
			? [desc(post.viewCount), desc(post.publishedAt)]
			: [desc(post.publishedAt), desc(post.id)];

	// The lead story sits above the list on page 1; the list pages through the rest.
	const listTotal = Math.max(0, total - 1);
	const pageCount = Math.max(1, Math.ceil(listTotal / PAGE_SIZE));
	const rawPage = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
	const currentPage = Math.min(Math.max(1, Number.isFinite(rawPage) ? rawPage : 1), pageCount);

	const fields = {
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
		viewCount: post.viewCount
	};

	const [leadRows, listRows] = await Promise.all([
		db
			.select(fields)
			.from(post)
			.leftJoin(editorialMember, eq(post.authorId, editorialMember.userId))
			.where(live)
			.orderBy(...order)
			.limit(1),
		db
			.select(fields)
			.from(post)
			.leftJoin(editorialMember, eq(post.authorId, editorialMember.userId))
			.where(live)
			.orderBy(...order)
			.limit(PAGE_SIZE)
			.offset(1 + (currentPage - 1) * PAGE_SIZE)
	]);

	const missingAuthors = Array.from(
		new Set(
			[...leadRows, ...listRows]
				.filter((r) => !r.authorDisplayName && r.authorId && r.authorId !== '__seed__')
				.map((r) => r.authorId)
		)
	);
	const authorUsers = missingAuthors.length
		? await authDb.query.user.findMany({ where: inArray(authUser.id, missingAuthors) })
		: [];
	const authorNames = new Map(authorUsers.map((u) => [u.id, u.name]));
	const tagMap = await tagsForPosts([...leadRows, ...listRows].map((r) => r.id));
	const toRow = (r: (typeof listRows)[number]) => {
		const { body, authorId, authorDisplayName, ...rest } = r;
		return {
			...rest,
			tags: tagMap.get(r.id) ?? [],
			authorName: authorDisplayName || authorNames.get(authorId) || 'Editorial Board',
			readMinutes: readMinutesFromHtml(body)
		};
	};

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
		.where(deskLive)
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

	return {
		category: cat,
		lead: leadRows[0] ? toRow(leadRows[0]) : null,
		posts: listRows.map(toRow),
		total,
		deskIndex,
		deskTotal,
		sort,
		currentPage,
		pageCount,
		contributors,
		topics,
		activeTag: activeTag ? { slug: activeTag.slug, name: activeTag.name } : null
	};
};
