import { db } from '$lib/server/db';
import { post, category, comment, editorialMember, type PostStatus } from '$lib/server/db/schema';
import { authDb } from '$lib/server/db/auth-db';
import { user as authUser } from '$lib/server/db/auth.schema.mysql';
import { requireEditor, requireMember } from '$lib/server/members';
import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { addTagToPosts, tagsForPosts } from '$lib/server/tags';
import { normalizeTagNames } from '$lib/tags';
import type { Actions, PageServerLoad } from './$types';

const MAX_BULK = 200;

export const load: PageServerLoad = async ({ locals }) => {
	requireMember(locals);
	const now = new Date();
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
			coverImageUrl: post.coverImageUrl,
			categoryId: post.categoryId,
			categorySlug: category.slug,
			categoryName: category.name
		})
		.from(post)
		.innerJoin(category, eq(post.categoryId, category.id))
		.orderBy(desc(post.updatedAt))
		.limit(2000);

	const commentRows = await db
		.select({ postId: comment.postId, n: sql<number>`COUNT(*)` })
		.from(comment)
		.groupBy(comment.postId);
	const commentMap = new Map(commentRows.map((c) => [c.postId, Number(c.n)]));

	const [counts] = await db
		.select({
			all: sql<number>`COUNT(*)`,
			drafts: sql<number>`SUM(CASE WHEN ${post.status} = 'draft' THEN 1 ELSE 0 END)`,
			pending: sql<number>`SUM(CASE WHEN ${post.status} = 'pending' THEN 1 ELSE 0 END)`,
			published: sql<number>`SUM(CASE WHEN ${post.status} = 'published' AND (${post.publishedAt} IS NULL OR ${post.publishedAt} <= ${now}) THEN 1 ELSE 0 END)`,
			scheduled: sql<number>`SUM(CASE WHEN ${post.status} = 'published' AND ${post.publishedAt} > ${now} THEN 1 ELSE 0 END)`,
			archived: sql<number>`SUM(CASE WHEN ${post.status} = 'archived' THEN 1 ELSE 0 END)`
		})
		.from(post);

	const authorIds = Array.from(new Set(rows.map((r) => r.authorId).filter(Boolean)));
	const authors = authorIds.length
		? await authDb.query.user.findMany({ where: inArray(authUser.id, authorIds) })
		: [];
	const authorMap = new Map(authors.map((u) => [u.id, u.name]));

	const tagMap = await tagsForPosts(rows.map((r) => r.id));

	const posts = rows.map((r) => ({
		...r,
		authorName: authorMap.get(r.authorId) ?? 'Editorial Board',
		commentCount: commentMap.get(r.id) ?? 0,
		tags: tagMap.get(r.id) ?? []
	}));

	// Tag filter options: every tag used by a listed post, alphabetical.
	const tagOptions = Array.from(
		new Map(posts.flatMap((p) => p.tags).map((t) => [t.slug, t])).values()
	).sort((a, b) => a.name.localeCompare(b.name));

	// Targets for bulk "Move to desk" / "Reassign author".
	const categories = await db
		.select({ id: category.id, name: category.name })
		.from(category)
		.orderBy(asc(category.sortOrder));
	const memberRows = await db
		.select({
			userId: editorialMember.userId,
			displayName: editorialMember.displayName,
			role: editorialMember.role
		})
		.from(editorialMember);
	const memberUsers = memberRows.length
		? await authDb.query.user.findMany({
				where: inArray(
					authUser.id,
					memberRows.map((m) => m.userId)
				)
			})
		: [];
	const memberNames = new Map(memberUsers.map((u) => [u.id, u.name]));
	const members = memberRows
		.map((m) => ({
			userId: m.userId,
			name: m.displayName || memberNames.get(m.userId) || m.userId,
			role: m.role
		}))
		.sort((a, b) => a.name.localeCompare(b.name));

	return {
		now: now.getTime(),
		posts,
		categories,
		members,
		tagOptions,
		counts: {
			all: Number(counts?.all ?? 0),
			drafts: Number(counts?.drafts ?? 0),
			pending: Number(counts?.pending ?? 0),
			published: Number(counts?.published ?? 0),
			scheduled: Number(counts?.scheduled ?? 0),
			archived: Number(counts?.archived ?? 0)
		}
	};
};

function parseIds(fd: FormData): number[] | null {
	const ids = Array.from(
		new Set(
			fd
				.getAll('ids')
				.map((v) => Number(v))
				.filter((n) => Number.isInteger(n) && n > 0)
		)
	);
	if (ids.length === 0 || ids.length > MAX_BULK) return null;
	return ids;
}

const idsError = `Select between 1 and ${MAX_BULK} posts`;

export const actions: Actions = {
	bulkMove: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const ids = parseIds(fd);
		if (!ids) return fail(400, { error: idsError });
		const categoryId = Number(fd.get('categoryId'));
		if (!Number.isInteger(categoryId) || categoryId <= 0) {
			return fail(400, { error: 'Choose a desk' });
		}
		const cat = await db.query.category.findFirst({ where: eq(category.id, categoryId) });
		if (!cat) return fail(400, { error: 'Desk not found' });
		await db.update(post).set({ categoryId }).where(inArray(post.id, ids));
		return { bulk: `Moved ${ids.length} ${ids.length === 1 ? 'post' : 'posts'} to ${cat.name}` };
	},
	bulkReassign: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const ids = parseIds(fd);
		if (!ids) return fail(400, { error: idsError });
		const authorId = String(fd.get('authorId') ?? '').trim();
		if (!authorId) return fail(400, { error: 'Choose an author' });
		const member = await db.query.editorialMember.findFirst({
			where: eq(editorialMember.userId, authorId)
		});
		if (!member) return fail(400, { error: 'Author must be an editorial board member' });
		await db.update(post).set({ authorId }).where(inArray(post.id, ids));
		return { bulk: `Reassigned ${ids.length} ${ids.length === 1 ? 'post' : 'posts'}` };
	},
	bulkArchive: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const ids = parseIds(fd);
		if (!ids) return fail(400, { error: idsError });
		await db.update(post).set({ status: 'archived' }).where(inArray(post.id, ids));
		return { bulk: `Archived ${ids.length} ${ids.length === 1 ? 'post' : 'posts'}` };
	},
	bulkAddTag: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const ids = parseIds(fd);
		if (!ids) return fail(400, { error: idsError });
		const [ref] = normalizeTagNames([fd.get('tag')], 1);
		if (!ref) return fail(400, { error: 'Enter a tag name' });
		const existing = await db.select({ id: post.id }).from(post).where(inArray(post.id, ids));
		if (existing.length === 0) return fail(400, { error: 'Posts not found' });
		await db.transaction((tx) =>
			addTagToPosts(
				tx,
				existing.map((r) => r.id),
				ref
			)
		);
		return {
			bulk: `Tagged ${existing.length} ${existing.length === 1 ? 'post' : 'posts'} “${ref.name}”`
		};
	},
	bulkPublish: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const ids = parseIds(fd);
		if (!ids) return fail(400, { error: idsError });
		// Keep any existing (possibly scheduled) publish date; only stamp posts that never had one.
		await db.transaction(async (tx) => {
			await tx
				.update(post)
				.set({ publishedAt: new Date() })
				.where(and(inArray(post.id, ids), isNull(post.publishedAt)));
			await tx.update(post).set({ status: 'published' }).where(inArray(post.id, ids));
		});
		return { bulk: `Published ${ids.length} ${ids.length === 1 ? 'post' : 'posts'}` };
	}
};
