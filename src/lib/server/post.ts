import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { post } from '$lib/server/db/schema';

export async function submitForReview(postId: number) {
	await db.update(post).set({ status: 'pending' }).where(eq(post.id, postId));
}

export async function publishPost(postId: number, publishedAt: Date = new Date()) {
	await db.update(post).set({ status: 'published', publishedAt }).where(eq(post.id, postId));
}

export async function unschedulePost(postId: number) {
	await db.update(post).set({ status: 'draft', publishedAt: null }).where(eq(post.id, postId));
}

export async function archivePost(postId: number) {
	await db.update(post).set({ status: 'archived' }).where(eq(post.id, postId));
}

export async function rejectPost(postId: number) {
	await db.update(post).set({ status: 'draft' }).where(eq(post.id, postId));
}
