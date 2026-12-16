import { db } from '$lib/server/db';
import { category, editorialMember, post, postRevision } from '$lib/server/db/schema';
import { authDb } from '$lib/server/db/auth-db';
import { user as authUser } from '$lib/server/db/auth.schema.mysql';
import { requireEditor, requireMember } from '$lib/server/members';
import { sanitizeHtml } from '$lib/server/sanitize-html';
import { slugify, uniqueSlug } from '$lib/slug';
import { recordRevision } from '$lib/server/revisions';
import { setPostTags, tagSuggestions, tagsForPosts, type Tx } from '$lib/server/tags';
import { and, asc, desc, eq, inArray, ne } from 'drizzle-orm';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

async function loadPostOr404(id: number) {
	const row = await db.query.post.findFirst({ where: eq(post.id, id) });
	if (!row) error(404, 'Post not found');
	return row;
}

function canEdit(role: string | null, post: { authorId: string }, userId: string) {
	if (role === 'editor') return true;
	if (role === 'writer' && post.authorId === userId) return true;
	return false;
}

export const load: PageServerLoad = async ({ params, locals }) => {
	const { userId, role } = requireMember(locals);
	const id = Number(params.id);
	if (!Number.isFinite(id)) error(400, 'Invalid post id');
	const row = await loadPostOr404(id);
	if (!canEdit(role, row, userId)) error(403, 'Not your post');

	const categories = await db
		.select({ id: category.id, name: category.name, slug: category.slug })
		.from(category)
		.orderBy(asc(category.sortOrder));

	// Read-only: who wrote it, for the Story panel.
	const [authorUser, authorMember] = await Promise.all([
		authDb.query.user.findFirst({ where: eq(authUser.id, row.authorId) }),
		db.query.editorialMember.findFirst({ where: eq(editorialMember.userId, row.authorId) })
	]);
	const author = {
		name: authorMember?.displayName || authorUser?.name || 'Editorial Board',
		image: authorUser?.image ?? null,
		role: authorMember?.role ?? null
	};

	const [tagMap, suggestions, revisionRows] = await Promise.all([
		tagsForPosts([row.id]),
		tagSuggestions(),
		db
			.select({
				id: postRevision.id,
				action: postRevision.action,
				status: postRevision.status,
				title: postRevision.title,
				editorId: postRevision.editorId,
				createdAt: postRevision.createdAt
			})
			.from(postRevision)
			.where(eq(postRevision.postId, row.id))
			.orderBy(desc(postRevision.createdAt), desc(postRevision.id))
			.limit(50)
	]);

	// Editor names: editorial display name wins over the account name (same rule as bylines).
	const editorIds = Array.from(new Set(revisionRows.map((r) => r.editorId).filter(Boolean)));
	const [editorUsers, editorMembers] = editorIds.length
		? await Promise.all([
				authDb.query.user.findMany({ where: inArray(authUser.id, editorIds) }),
				db
					.select({ userId: editorialMember.userId, displayName: editorialMember.displayName })
					.from(editorialMember)
					.where(inArray(editorialMember.userId, editorIds))
			])
		: [[], []];
	const editorNames = new Map<string, string>(editorUsers.map((u) => [u.id, u.name]));
	for (const m of editorMembers) if (m.displayName) editorNames.set(m.userId, m.displayName);
	const revisions = revisionRows.map((r) => ({
		...r,
		editorName: editorNames.get(r.editorId) ?? 'Unknown editor'
	}));

	return {
		post: row,
		categories,
		author,
		now: Date.now(),
		tags: (tagMap.get(row.id) ?? []).map((t) => t.name),
		tagSuggestions: suggestions,
		revisions,
		canRestore: canEdit(role, row, userId)
	};
};

function parseDateLocal(input: string | null): Date | null {
	if (!input) return null;
	const d = new Date(input);
	return Number.isNaN(d.getTime()) ? null : d;
}

/** Validate the form and build the post update. Reads only; the caller writes it inside a tx. */
async function parseEdits(id: number, fd: FormData, allowMeta: boolean) {
	const title = String(fd.get('title') ?? '').trim();
	if (!title) return { ok: false as const, error: 'Title is required' };
	const categoryIdRaw = String(fd.get('categoryId') ?? '').trim();
	const categoryId = Number(categoryIdRaw);
	if (!categoryId) return { ok: false as const, error: 'Choose a desk' };

	const slugInput = String(fd.get('slug') ?? '').trim();
	const baseSlug = slugify(slugInput || title) || 'untitled';
	const existing = await db.select({ slug: post.slug }).from(post).where(ne(post.id, id));
	const finalSlug = uniqueSlug(
		baseSlug,
		existing.map((r) => r.slug)
	);

	const subtitle = String(fd.get('subtitle') ?? '').trim() || null;
	const excerpt = String(fd.get('excerpt') ?? '').trim() || null;
	const coverImageUrl = String(fd.get('coverImageUrl') ?? '').trim() || null;
	const body = sanitizeHtml(String(fd.get('body') ?? ''));

	const update: Record<string, unknown> = {
		title,
		slug: finalSlug,
		subtitle,
		excerpt,
		coverImageUrl,
		body,
		categoryId
	};

	if (allowMeta) {
		update.isFeatured = fd.get('isFeatured') === 'on';
		const rankRaw = String(fd.get('featuredRank') ?? '').trim();
		update.featuredRank = rankRaw ? Number(rankRaw) : null;
	}

	return { ok: true as const, update };
}

/** Write the parsed edits plus tags (only when the editor sent the tags field). */
async function writeEdits(tx: Tx, id: number, fd: FormData, update: Record<string, unknown>) {
	await tx.update(post).set(update).where(eq(post.id, id));
	if (fd.get('tagsPresent') === '1') await setPostTags(tx, id, fd.getAll('tags'));
}

export const actions: Actions = {
	save: async ({ params, request, locals }) => {
		const { userId, role } = requireMember(locals);
		const id = Number(params.id);
		const row = await loadPostOr404(id);
		if (!canEdit(role, row, userId)) error(403, 'Not your post');
		if (role !== 'editor' && row.status === 'published') {
			return fail(403, { error: 'Only an editor can change a published post' });
		}
		const fd = await request.formData();
		const res = await parseEdits(id, fd, role === 'editor');
		if (!res.ok) return fail(400, { error: res.error });
		await db.transaction(async (tx) => {
			await writeEdits(tx, id, fd, res.update);
			await recordRevision(tx, id, userId, 'save');
		});
		return { saved: true };
	},
	submit: async ({ params, request, locals }) => {
		const { userId, role } = requireMember(locals);
		const id = Number(params.id);
		const row = await loadPostOr404(id);
		if (!canEdit(role, row, userId)) error(403, 'Not your post');
		if (role !== 'editor' && row.status === 'published') {
			return fail(403, { error: 'Only an editor can change a published post' });
		}
		const fd = await request.formData();
		const res = await parseEdits(id, fd, role === 'editor');
		if (!res.ok) return fail(400, { error: res.error });
		await db.transaction(async (tx) => {
			await writeEdits(tx, id, fd, res.update);
			// Same as submitForReview(), on the transaction's connection.
			await tx.update(post).set({ status: 'pending' }).where(eq(post.id, id));
			await recordRevision(tx, id, userId, 'submit');
		});
		return { saved: true, status: 'pending' };
	},
	publish: async ({ params, request, locals }) => {
		const { userId } = requireEditor(locals);
		const id = Number(params.id);
		await loadPostOr404(id);
		const fd = await request.formData();
		const res = await parseEdits(id, fd, true);
		if (!res.ok) return fail(400, { error: res.error });
		const scheduled = parseDateLocal(String(fd.get('publishedAt') ?? '').trim() || null);
		await db.transaction(async (tx) => {
			await writeEdits(tx, id, fd, res.update);
			// Same as publishPost(), on the transaction's connection.
			await tx
				.update(post)
				.set({ status: 'published', publishedAt: scheduled ?? new Date() })
				.where(eq(post.id, id));
			await recordRevision(tx, id, userId, 'publish');
		});
		return { saved: true, status: 'published' };
	},
	archive: async ({ params, locals }) => {
		const { userId } = requireEditor(locals);
		const id = Number(params.id);
		await loadPostOr404(id);
		await db.transaction(async (tx) => {
			// Same as archivePost(), on the transaction's connection.
			await tx.update(post).set({ status: 'archived' }).where(eq(post.id, id));
			await recordRevision(tx, id, userId, 'archive');
		});
		return { saved: true, status: 'archived' };
	},
	restore: async ({ params, request, locals }) => {
		const { userId, role } = requireMember(locals);
		const id = Number(params.id);
		const row = await loadPostOr404(id);
		if (!canEdit(role, row, userId)) error(403, 'Not your post');
		if (role !== 'editor' && row.status === 'published') {
			return fail(403, { error: 'Only an editor can change a published post' });
		}
		const fd = await request.formData();
		const revisionId = Number(fd.get('revisionId'));
		if (!Number.isInteger(revisionId) || revisionId <= 0) {
			return fail(400, { error: 'Choose a version to restore' });
		}
		const rev = await db.query.postRevision.findFirst({
			where: and(eq(postRevision.id, revisionId), eq(postRevision.postId, id))
		});
		if (!rev) return fail(404, { error: 'That version no longer exists' });
		await db.transaction(async (tx) => {
			await tx
				.update(post)
				.set({
					title: rev.title,
					subtitle: rev.subtitle,
					excerpt: rev.excerpt,
					body: sanitizeHtml(rev.body)
				})
				.where(eq(post.id, id));
			await recordRevision(tx, id, userId, 'restore');
		});
		return { saved: true, restored: Date.now() };
	},
	delete: async ({ params, locals }) => {
		requireEditor(locals);
		const id = Number(params.id);
		await loadPostOr404(id);
		await db.delete(post).where(eq(post.id, id));
		redirect(303, '/admin/posts');
	}
};
