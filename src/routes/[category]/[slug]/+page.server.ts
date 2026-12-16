import { db } from '$lib/server/db';
import { post, category, comment, reaction, editorialMember } from '$lib/server/db/schema';
import { authDb } from '$lib/server/db/auth-db';
import { user as authUser } from '$lib/server/db/auth.schema.mysql';
import { checkRate } from '$lib/server/rate-limit';
import { sanitizeHtml } from '$lib/server/sanitize-html';
import { tagsForPosts } from '$lib/server/tags';
import { recordView } from '$lib/server/views';
import { and, desc, eq, inArray, lte, ne, sql } from 'drizzle-orm';
import { LEGACY_DESK_SLUGS } from '$lib/desk';
import { error, redirect, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, request, getClientAddress, locals }) => {
	const cat = await db.query.category.findFirst({
		where: eq(category.slug, params.category)
	});
	if (!cat) {
		const renamed = LEGACY_DESK_SLUGS[params.category];
		if (renamed) redirect(301, `/${renamed}/${params.slug}`);
		error(404, 'Section not found');
	}

	const article = await db.query.post.findFirst({
		where: and(
			eq(post.slug, params.slug),
			eq(post.categoryId, cat.id),
			eq(post.status, 'published'),
			lte(post.publishedAt, new Date())
		)
	});
	if (!article) error(404, 'Article not found');

	// Count real page views only: GET requests (not the reload after a comment/react action),
	// not editorial board members checking their own site, not crawlers. Never blocks render.
	if (request.method === 'GET' && !locals.user?.role) {
		// Same client-IP rule as the tip line (Cloudflare header first).
		let ip = request.headers.get('cf-connecting-ip') ?? '';
		if (!ip) {
			try {
				ip = getClientAddress();
			} catch {
				ip = 'unknown';
			}
		}
		const ua = request.headers.get('user-agent');
		recordView(article.id, locals.user?.id ?? `${ip}|${(ua ?? '').slice(0, 120)}`, ua);
	}

	// Author display name — falls back gracefully when seed-only author IDs are used.
	let authorName = 'Editorial Board';
	let authorImage: string | null = null;
	if (article.authorId && article.authorId !== '__seed__') {
		const [u, member] = await Promise.all([
			authDb.query.user.findFirst({ where: eq(authUser.id, article.authorId) }),
			db.query.editorialMember.findFirst({ where: eq(editorialMember.userId, article.authorId) })
		]);
		if (u) {
			authorName = u.name;
			authorImage = u.image ?? null;
		}
		// Same byline rule as the front page and desk lists: editorial display name wins.
		if (member?.displayName) authorName = member.displayName;
	}

	const related = await db
		.select({
			id: post.id,
			slug: post.slug,
			title: post.title,
			publishedAt: post.publishedAt,
			categorySlug: category.slug,
			authorId: post.authorId,
			authorDisplayName: editorialMember.displayName
		})
		.from(post)
		.innerJoin(category, eq(post.categoryId, category.id))
		.leftJoin(editorialMember, eq(post.authorId, editorialMember.userId))
		.where(
			and(
				eq(post.categoryId, cat.id),
				eq(post.status, 'published'),
				lte(post.publishedAt, new Date()),
				ne(post.id, article.id)
			)
		)
		.orderBy(desc(post.publishedAt))
		.limit(3);

	const relatedMissing = Array.from(
		new Set(
			related
				.filter((r) => !r.authorDisplayName && r.authorId && r.authorId !== '__seed__')
				.map((r) => r.authorId)
		)
	);
	const relatedUsers = relatedMissing.length
		? await authDb.query.user.findMany({ where: inArray(authUser.id, relatedMissing) })
		: [];
	const relatedNames = new Map(relatedUsers.map((u) => [u.id, u.name]));
	const relatedWithAuthor = related.map(({ authorId, authorDisplayName, ...r }) => ({
		...r,
		authorName: authorDisplayName || relatedNames.get(authorId) || 'Editorial Board'
	}));

	const comments = await db
		.select({
			id: comment.id,
			body: comment.body,
			authorId: comment.authorId,
			createdAt: comment.createdAt
		})
		.from(comment)
		.where(and(eq(comment.postId, article.id), eq(comment.status, 'approved')))
		.orderBy(desc(comment.createdAt))
		.limit(50);

	const commenterIds = Array.from(new Set(comments.map((c) => c.authorId).filter(Boolean)));
	const commenters = commenterIds.length
		? await authDb.query.user.findMany({ where: inArray(authUser.id, commenterIds) })
		: [];
	const commenterMap = new Map(commenters.map((u) => [u.id, u]));

	const commentsWithAuthor = comments.map((c) => ({
		...c,
		authorName: commenterMap.get(c.authorId)?.name ?? 'Anonymous',
		authorImage: commenterMap.get(c.authorId)?.image ?? null
	}));

	const tagMap = await tagsForPosts([article.id]);

	const [reactionRow] = await db
		.select({ count: sql<number>`COUNT(*)` })
		.from(reaction)
		.where(eq(reaction.postId, article.id));

	return {
		category: cat,
		// Rendered with {@html}: sanitise on the way out so rows saved before the sanitizer are covered.
		article: { ...article, body: sanitizeHtml(article.body) },
		authorName,
		authorImage,
		related: relatedWithAuthor,
		comments: commentsWithAuthor,
		reactionCount: Number(reactionRow?.count ?? 0),
		tags: tagMap.get(article.id) ?? []
	};
};

export const actions: Actions = {
	comment: async ({ params, request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Sign in to comment' });
		if (!checkRate(`comment:${locals.user.id}`, 10, 10 * 60 * 1000)) {
			return fail(429, { error: 'Too many comments. Try again in a few minutes.' });
		}
		const cat = await db.query.category.findFirst({ where: eq(category.slug, params.category) });
		if (!cat) return fail(404, { error: 'Section not found' });
		const article = await db.query.post.findFirst({
			where: and(
				eq(post.slug, params.slug),
				eq(post.categoryId, cat.id),
				eq(post.status, 'published')
			)
		});
		if (!article) return fail(404, { error: 'Article not found' });
		const fd = await request.formData();
		const body = String(fd.get('body') ?? '').trim();
		if (!body) return fail(400, { error: 'Write something first' });
		if (body.length > 4000) return fail(400, { error: 'Comment is too long (max 4000 chars)' });
		await db.insert(comment).values({
			postId: article.id,
			authorId: locals.user.id,
			body,
			status: 'approved'
		});
		return { ok: true };
	},
	react: async ({ params, locals }) => {
		if (!locals.user) return fail(401, { error: 'Sign in to react' });
		const cat = await db.query.category.findFirst({ where: eq(category.slug, params.category) });
		if (!cat) return fail(404, { error: 'Section not found' });
		const article = await db.query.post.findFirst({
			where: and(
				eq(post.slug, params.slug),
				eq(post.categoryId, cat.id),
				eq(post.status, 'published')
			)
		});
		if (!article) return fail(404, { error: 'Article not found' });
		const existing = await db.query.reaction.findFirst({
			where: and(
				eq(reaction.postId, article.id),
				eq(reaction.userId, locals.user.id),
				eq(reaction.kind, 'like')
			)
		});
		if (existing) {
			await db.delete(reaction).where(eq(reaction.id, existing.id));
			return { ok: true, reacted: false };
		}
		await db.insert(reaction).values({
			postId: article.id,
			userId: locals.user.id,
			kind: 'like'
		});
		return { ok: true, reacted: true };
	}
};
