import { eq, sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { post, postViewDaily } from '$lib/server/db/schema';
import { manilaDay } from '$lib/manila-date';

// One read per visitor per story per 30 minutes; crawlers and link unfurlers are not counted.
const DEDUPE_MS = 30 * 60 * 1000;
const MAX_KEYS = 50_000;
const seen = new Map<string, number>();

const BOT_UA =
	/bot|crawl|spider|slurp|preview|fetch|monitor|curl|wget|python|axios|node-fetch|headless|lighthouse|facebookexternalhit|embedly|whatsapp|telegram|discord|slack/i;

export function isLikelyBot(userAgent: string | null | undefined): boolean {
	return !userAgent || BOT_UA.test(userAgent);
}

function firstSighting(key: string, now: number): boolean {
	const last = seen.get(key);
	if (last !== undefined && now - last < DEDUPE_MS) return false;
	if (seen.size >= MAX_KEYS) {
		for (const [k, t] of seen) if (now - t >= DEDUPE_MS) seen.delete(k);
		if (seen.size >= MAX_KEYS) seen.clear();
	}
	seen.set(key, now);
	return true;
}

/**
 * Count a read: bump post.view_count (all-time) and today's post_view_daily row (Manila date).
 * Fire-and-forget: never throws, so a counting failure can't break the article page.
 */
export function recordView(postId: number, visitorKey: string, userAgent: string | null) {
	if (isLikelyBot(userAgent)) return;
	if (!firstSighting(`${visitorKey}:${postId}`, Date.now())) return;
	const day = manilaDay();
	Promise.all([
		db
			.update(post)
			// Setting updated_at to itself stops ON UPDATE CURRENT_TIMESTAMP: a read is not an edit.
			.set({ viewCount: sql`${post.viewCount} + 1`, updatedAt: sql`${post.updatedAt}` })
			.where(eq(post.id, postId)),
		db
			.insert(postViewDaily)
			.values({ postId, day, views: 1 })
			.onDuplicateKeyUpdate({ set: { views: sql`${postViewDaily.views} + 1` } })
	]).catch((err) => console.error('[views] could not record read', err));
}
