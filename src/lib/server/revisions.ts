import { eq } from 'drizzle-orm';
import { post, postRevision } from '$lib/server/db/schema';
import type { Tx } from '$lib/server/tags';

export type RevisionAction = 'create' | 'save' | 'submit' | 'publish' | 'archive' | 'restore';

/** Snapshot the post's current (just-saved) state into post_revision. Call inside the same tx. */
export async function recordRevision(
	tx: Tx,
	postId: number,
	editorId: string,
	action: RevisionAction
) {
	const [row] = await tx
		.select({
			title: post.title,
			subtitle: post.subtitle,
			excerpt: post.excerpt,
			body: post.body,
			status: post.status,
			categoryId: post.categoryId
		})
		.from(post)
		.where(eq(post.id, postId))
		.limit(1);
	if (!row) return;
	await tx.insert(postRevision).values({ postId, editorId, action, ...row });
}
