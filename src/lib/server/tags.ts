import { asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { postTag, tag } from '$lib/server/db/schema';
import { normalizeTagNames } from '$lib/tags';

/** A drizzle transaction handle (all tag/revision writes run inside one). */
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type TagRef = { slug: string; name: string };

/** Insert any missing tags (matched by slug) and return their ids, in input order. */
export async function upsertTags(tx: Tx, tags: TagRef[]): Promise<number[]> {
	if (tags.length === 0) return [];
	await tx
		.insert(tag)
		.values(tags.map((t) => ({ slug: t.slug, name: t.name })))
		// Existing tag keeps its original spelling.
		.onDuplicateKeyUpdate({ set: { name: sql`${tag.name}` } });
	const rows = await tx
		.select({ id: tag.id, slug: tag.slug })
		.from(tag)
		.where(
			inArray(
				tag.slug,
				tags.map((t) => t.slug)
			)
		);
	const bySlug = new Map(rows.map((r) => [r.slug, r.id]));
	return tags.map((t) => bySlug.get(t.slug)).filter((id): id is number => id !== undefined);
}

/** Replace a post's tags with the given raw names (cleaned and de-duplicated here). */
export async function setPostTags(tx: Tx, postId: number, rawNames: unknown[]) {
	const ids = await upsertTags(tx, normalizeTagNames(rawNames));
	await tx.delete(postTag).where(eq(postTag.postId, postId));
	if (ids.length) {
		await tx.insert(postTag).values(ids.map((tagId) => ({ postId, tagId })));
	}
}

/** Add one tag to many posts; existing links are left alone. */
export async function addTagToPosts(tx: Tx, postIds: number[], ref: TagRef) {
	const [tagId] = await upsertTags(tx, [ref]);
	if (!tagId || postIds.length === 0) return;
	await tx
		.insert(postTag)
		.values(postIds.map((postId) => ({ postId, tagId })))
		.onDuplicateKeyUpdate({ set: { tagId: sql`${postTag.tagId}` } });
}

/** Tags for each of the given posts, alphabetical. */
export async function tagsForPosts(postIds: number[]): Promise<Map<number, TagRef[]>> {
	const map = new Map<number, TagRef[]>();
	if (postIds.length === 0) return map;
	const rows = await db
		.select({ postId: postTag.postId, slug: tag.slug, name: tag.name })
		.from(postTag)
		.innerJoin(tag, eq(postTag.tagId, tag.id))
		.where(inArray(postTag.postId, Array.from(new Set(postIds))))
		.orderBy(asc(tag.name));
	for (const r of rows) {
		const list = map.get(r.postId) ?? [];
		list.push({ slug: r.slug, name: r.name });
		map.set(r.postId, list);
	}
	return map;
}

/** All tag names (most used first) for editor suggestions. */
export async function tagSuggestions(limit = 500): Promise<string[]> {
	const rows = await db
		.select({ name: tag.name, n: sql<number>`COUNT(${postTag.postId})` })
		.from(tag)
		.leftJoin(postTag, eq(postTag.tagId, tag.id))
		.groupBy(tag.id, tag.name)
		.orderBy(desc(sql`COUNT(${postTag.postId})`), asc(tag.name))
		.limit(limit);
	return rows.map((r) => r.name);
}
