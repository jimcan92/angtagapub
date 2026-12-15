import { db } from '$lib/server/db';
import { category, post } from '$lib/server/db/schema';
import { requireEditor, requireMember } from '$lib/server/members';
import { sanitizeHtml } from '$lib/server/sanitize-html';
import { slugify, uniqueSlug } from '$lib/slug';
import { archivePost, publishPost, submitForReview } from '$lib/server/post';
import { asc, eq, ne } from 'drizzle-orm';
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

	return { post: row, categories };
};

function parseDateLocal(input: string | null): Date | null {
	if (!input) return null;
	const d = new Date(input);
	return Number.isNaN(d.getTime()) ? null : d;
}

async function applyEdits(id: number, fd: FormData, allowMeta: boolean) {
	const title = String(fd.get('title') ?? '').trim();
	if (!title) return { ok: false as const, error: 'Title is required' };
	const categoryIdRaw = String(fd.get('categoryId') ?? '').trim();
	const categoryId = Number(categoryIdRaw);
	if (!categoryId) return { ok: false as const, error: 'Choose a desk' };

	const slugInput = String(fd.get('slug') ?? '').trim();
	const baseSlug = slugify(slugInput || title) || 'untitled';
	const existing = await db
		.select({ slug: post.slug })
		.from(post)
		.where(ne(post.id, id));
	const finalSlug = uniqueSlug(baseSlug, existing.map((r) => r.slug));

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

	await db.update(post).set(update).where(eq(post.id, id));
	return { ok: true as const };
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
		const res = await applyEdits(id, fd, role === 'editor');
		if (!res.ok) return fail(400, { error: res.error });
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
		const res = await applyEdits(id, fd, role === 'editor');
		if (!res.ok) return fail(400, { error: res.error });
		await submitForReview(id);
		return { saved: true, status: 'pending' };
	},
	publish: async ({ params, request, locals }) => {
		requireEditor(locals);
		const id = Number(params.id);
		await loadPostOr404(id);
		const fd = await request.formData();
		const res = await applyEdits(id, fd, true);
		if (!res.ok) return fail(400, { error: res.error });
		const scheduled = parseDateLocal(String(fd.get('publishedAt') ?? '').trim() || null);
		await publishPost(id, scheduled ?? new Date());
		return { saved: true, status: 'published' };
	},
	archive: async ({ params, locals }) => {
		requireEditor(locals);
		const id = Number(params.id);
		await loadPostOr404(id);
		await archivePost(id);
		return { saved: true, status: 'archived' };
	},
	delete: async ({ params, locals }) => {
		requireEditor(locals);
		const id = Number(params.id);
		await loadPostOr404(id);
		await db.delete(post).where(eq(post.id, id));
		redirect(303, '/admin/posts');
	}
};
