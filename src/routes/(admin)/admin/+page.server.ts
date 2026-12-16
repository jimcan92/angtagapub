import { db } from '$lib/server/db';
import {
	post,
	comment,
	editorialMember,
	category,
	tip,
	postViewDaily,
	newsletterSubscriber
} from '$lib/server/db/schema';
import { authDb } from '$lib/server/db/auth-db';
import { user as authUser } from '$lib/server/db/auth.schema.mysql';
import { requireMember } from '$lib/server/members';
import { and, asc, desc, eq, gt, gte, inArray, isNull, lte, sql } from 'drizzle-orm';
import { addDays, dayRange, manilaDay } from '$lib/manila-date';
import { NEWSROOM_TZ, WORDS_PER_MINUTE, wordCount } from '$lib/components/admin/format';
import type { PageServerLoad } from './$types';

const DAY = 24 * 60 * 60 * 1000;

/** yyyy-mm-dd in newsroom time. */
function dayKey(d: Date) {
	return d.toLocaleDateString('en-CA', { timeZone: NEWSROOM_TZ });
}

async function nameMap(ids: string[]) {
	const unique = Array.from(new Set(ids.filter(Boolean)));
	if (unique.length === 0) return new Map<string, string>();
	const [users, members] = await Promise.all([
		authDb.query.user.findMany({ where: inArray(authUser.id, unique) }),
		db
			.select({ userId: editorialMember.userId, displayName: editorialMember.displayName })
			.from(editorialMember)
			.where(inArray(editorialMember.userId, unique))
	]);
	const map = new Map<string, string>(users.map((u) => [u.id, u.name]));
	for (const m of members) if (m.displayName) map.set(m.userId, m.displayName);
	return map;
}

export const load: PageServerLoad = async ({ parent, locals }) => {
	requireMember(locals);
	await parent();

	const now = new Date();
	const weekAgo = new Date(now.getTime() - 7 * DAY);
	const twoWeeksAgo = new Date(now.getTime() - 14 * DAY);
	const sixtyDaysAgo = new Date(now.getTime() - 60 * DAY);
	const weekAhead = new Date(now.getTime() + 7 * DAY);
	// Manila calendar days for the reads windows: "7d" = today and the 6 days before it.
	const today = manilaDay(now);
	const readsFrom = addDays(today, -6);
	const prevReadsFrom = addDays(today, -13);

	const [
		[counts],
		[commentCounts],
		[tipCounts],
		reviewQueueRows,
		topPosts,
		schedule,
		recentPublished,
		publishedBodies,
		recentPosts,
		recentComments,
		recentTips,
		dailyReads,
		topWeekRows,
		[subCounts]
	] = await Promise.all([
		db
			.select({
				drafts: sql<number>`SUM(CASE WHEN ${post.status} = 'draft' THEN 1 ELSE 0 END)`,
				pending: sql<number>`SUM(CASE WHEN ${post.status} = 'pending' THEN 1 ELSE 0 END)`,
				published: sql<number>`SUM(CASE WHEN ${post.status} = 'published' AND (${post.publishedAt} IS NULL OR ${post.publishedAt} <= ${now}) THEN 1 ELSE 0 END)`,
				scheduled: sql<number>`SUM(CASE WHEN ${post.status} = 'published' AND ${post.publishedAt} > ${now} THEN 1 ELSE 0 END)`,
				totalReads: sql<number>`COALESCE(SUM(${post.viewCount}), 0)`
			})
			.from(post),
		db
			.select({
				thisWeek: sql<number>`SUM(CASE WHEN ${comment.createdAt} >= ${weekAgo} THEN 1 ELSE 0 END)`,
				lastWeek: sql<number>`SUM(CASE WHEN ${comment.createdAt} < ${weekAgo} THEN 1 ELSE 0 END)`
			})
			.from(comment)
			.where(gte(comment.createdAt, twoWeeksAgo)),
		db
			.select({ fresh: sql<number>`SUM(CASE WHEN ${tip.status} = 'new' THEN 1 ELSE 0 END)` })
			.from(tip),
		db
			.select({
				id: post.id,
				title: post.title,
				authorId: post.authorId,
				updatedAt: post.updatedAt,
				categoryName: category.name
			})
			.from(post)
			.innerJoin(category, eq(post.categoryId, category.id))
			.where(eq(post.status, 'pending'))
			.orderBy(desc(post.updatedAt))
			.limit(6),
		db
			.select({
				id: post.id,
				title: post.title,
				viewCount: post.viewCount,
				categoryName: category.name
			})
			.from(post)
			.innerJoin(category, eq(post.categoryId, category.id))
			.where(and(eq(post.status, 'published'), lte(post.publishedAt, now)))
			.orderBy(desc(post.viewCount))
			.limit(5),
		// Same definition as /admin/scheduled: published with a future publishedAt, within 7 days.
		db
			.select({
				id: post.id,
				title: post.title,
				publishedAt: post.publishedAt,
				categoryName: category.name
			})
			.from(post)
			.innerJoin(category, eq(post.categoryId, category.id))
			.where(
				and(
					eq(post.status, 'published'),
					gt(post.publishedAt, now),
					lte(post.publishedAt, weekAhead)
				)
			)
			.orderBy(asc(post.publishedAt))
			.limit(7),
		// Publish dates for the "stories published per day" chart (up to 60 days back).
		db
			.select({ publishedAt: post.publishedAt })
			.from(post)
			.where(
				and(
					eq(post.status, 'published'),
					gte(post.publishedAt, sixtyDaysAgo),
					lte(post.publishedAt, now)
				)
			),
		// Bodies of the latest published stories, for the average read time.
		db
			.select({ body: post.body })
			.from(post)
			.where(and(eq(post.status, 'published'), lte(post.publishedAt, now)))
			.orderBy(desc(post.publishedAt))
			.limit(100),
		db
			.select({
				id: post.id,
				title: post.title,
				status: post.status,
				authorId: post.authorId,
				updatedAt: post.updatedAt,
				publishedAt: post.publishedAt,
				categoryName: category.name
			})
			.from(post)
			.innerJoin(category, eq(post.categoryId, category.id))
			.orderBy(desc(post.updatedAt))
			.limit(6),
		db
			.select({
				id: comment.id,
				authorId: comment.authorId,
				createdAt: comment.createdAt,
				postId: comment.postId,
				postTitle: post.title
			})
			.from(comment)
			.innerJoin(post, eq(comment.postId, post.id))
			.orderBy(desc(comment.createdAt))
			.limit(4),
		db
			.select({ id: tip.id, createdAt: tip.createdAt, status: tip.status })
			.from(tip)
			.orderBy(desc(tip.createdAt))
			.limit(2),
		// Reads per Manila day across all posts (post_view_daily), for the chart and 7d totals.
		db
			.select({
				// Formatted in SQL: mysql2 would otherwise hand back a JS Date for a DATE column.
				day: sql<string>`DATE_FORMAT(${postViewDaily.day}, '%Y-%m-%d')`,
				views: sql<number>`SUM(${postViewDaily.views})`
			})
			.from(postViewDaily)
			.groupBy(postViewDaily.day)
			.orderBy(asc(postViewDaily.day)),
		// Top stories by reads in the last 7 days.
		db
			.select({
				id: post.id,
				title: post.title,
				categoryName: category.name,
				reads: sql<number>`SUM(${postViewDaily.views})`
			})
			.from(postViewDaily)
			.innerJoin(post, eq(postViewDaily.postId, post.id))
			.innerJoin(category, eq(post.categoryId, category.id))
			.where(gte(postViewDaily.day, readsFrom))
			.groupBy(post.id, post.title, category.name)
			.orderBy(desc(sql`SUM(${postViewDaily.views})`))
			.limit(5),
		// New newsletter sign-ups (still subscribed): last 7 days vs the 7 before.
		db
			.select({
				thisWeek: sql<number>`SUM(CASE WHEN ${newsletterSubscriber.createdAt} >= ${weekAgo} THEN 1 ELSE 0 END)`,
				lastWeek: sql<number>`SUM(CASE WHEN ${newsletterSubscriber.createdAt} < ${weekAgo} THEN 1 ELSE 0 END)`
			})
			.from(newsletterSubscriber)
			.where(
				and(
					gte(newsletterSubscriber.createdAt, twoWeeksAgo),
					isNull(newsletterSubscriber.unsubscribedAt)
				)
			)
	]);

	const names = await nameMap([
		...reviewQueueRows.map((r) => r.authorId),
		...recentPosts.map((r) => r.authorId),
		...recentComments.map((c) => c.authorId)
	]);

	// Stories published per day, newest last. Keys are newsroom-local calendar days.
	const perDay = new Map<string, number>();
	for (const r of recentPublished) {
		if (!r.publishedAt) continue;
		const k = dayKey(new Date(r.publishedAt));
		perDay.set(k, (perDay.get(k) ?? 0) + 1);
	}
	const publishedSeries = Array.from({ length: 60 }, (_, i) => {
		const d = new Date(now.getTime() - (59 - i) * DAY);
		const k = dayKey(d);
		return { key: k, day: Number(k.slice(8, 10)), count: perDay.get(k) ?? 0 };
	});
	const sumLast = (from: number, to: number) =>
		publishedSeries.slice(from, to).reduce((a, b) => a + b.count, 0);
	const publishedThisWeek = sumLast(53, 60);
	const publishedLastWeek = sumLast(46, 53);

	// Daily reads series: at least 60 days, or back to the first recorded day ("All").
	const readsByDay = new Map(dailyReads.map((r) => [String(r.day), Number(r.views ?? 0)]));
	const firstReadDay = dailyReads.length ? String(dailyReads[0].day) : null;
	const seriesFrom =
		firstReadDay && firstReadDay < addDays(today, -59) ? firstReadDay : addDays(today, -59);
	const readsSeries = dayRange(seriesFrom, today).map((k) => ({
		key: k,
		day: Number(k.slice(8, 10)),
		count: readsByDay.get(k) ?? 0
	}));
	const sumReads = (from: string, to: string) =>
		readsSeries.filter((d) => d.key >= from && d.key <= to).reduce((a, b) => a + b.count, 0);
	const readsThisWeek = sumReads(readsFrom, today);
	const readsLastWeek = sumReads(prevReadsFrom, addDays(readsFrom, -1));

	const words = publishedBodies.map((b) => wordCount(b.body)).filter((n) => n > 0);
	const avgReadSeconds = words.length
		? Math.round((words.reduce((a, b) => a + b, 0) / words.length / WORDS_PER_MINUTE) * 60)
		: 0;

	// Real newsroom activity: post changes, reader comments, and incoming tips.
	type Activity = {
		key: string;
		who: string;
		what: string;
		target: string;
		href: string | null;
		at: Date;
		tone: 'orange' | 'sea' | 'green' | 'gray';
	};
	const verb: Record<string, (desk: string) => string> = {
		draft: () => 'is drafting',
		pending: (desk) => `submitted to ${desk} for review`,
		published: (desk) => `published in ${desk}`,
		archived: () => 'archived'
	};
	const activity: Activity[] = [
		...recentPosts.map((p) => {
			const scheduled = p.status === 'published' && p.publishedAt && p.publishedAt > now;
			return {
				key: `p${p.id}`,
				who: names.get(p.authorId) ?? 'Editorial Board',
				what: scheduled ? `scheduled for ${p.categoryName}` : verb[p.status](p.categoryName),
				target: p.title,
				href: `/admin/posts/${p.id}`,
				at: p.updatedAt,
				tone: (p.status === 'pending' ? 'orange' : p.status === 'published' ? 'green' : 'gray') as
					| 'orange'
					| 'green'
					| 'gray'
			};
		}),
		...recentComments.map((c) => ({
			key: `c${c.id}`,
			who: names.get(c.authorId) ?? 'A reader',
			what: 'commented on',
			target: c.postTitle,
			href: '/admin/comments',
			at: c.createdAt,
			tone: 'sea' as const
		})),
		...recentTips.map((t) => ({
			key: `t${t.id}`,
			who: 'Tip line',
			what: t.status === 'new' ? 'received a new tip' : 'logged a tip',
			target: '',
			href: '/admin/tips',
			at: t.createdAt,
			tone: 'orange' as const
		}))
	]
		.sort((a, b) => b.at.getTime() - a.at.getTime())
		.slice(0, 6);

	return {
		now: now.getTime(),
		counts: {
			drafts: Number(counts?.drafts ?? 0),
			pending: Number(counts?.pending ?? 0),
			published: Number(counts?.published ?? 0),
			scheduled: Number(counts?.scheduled ?? 0),
			totalReads: Number(counts?.totalReads ?? 0),
			commentsThisWeek: Number(commentCounts?.thisWeek ?? 0),
			commentsLastWeek: Number(commentCounts?.lastWeek ?? 0),
			newTips: Number(tipCounts?.fresh ?? 0),
			publishedThisWeek,
			publishedLastWeek,
			avgReadSeconds,
			readTimeSample: words.length,
			readsThisWeek,
			readsLastWeek,
			subscribersThisWeek: Number(subCounts?.thisWeek ?? 0),
			subscribersLastWeek: Number(subCounts?.lastWeek ?? 0)
		},
		reviewQueue: reviewQueueRows.map((r) => ({
			...r,
			authorName: names.get(r.authorId) ?? 'Editorial Board'
		})),
		// "Top this week" from daily reads; all-time view_count until daily data exists.
		topPosts: topWeekRows.length
			? topWeekRows.map((r) => ({
					id: r.id,
					title: r.title,
					categoryName: r.categoryName,
					viewCount: Number(r.reads ?? 0)
				}))
			: topPosts,
		topPostsBasis: (topWeekRows.length ? 'week' : 'all-time') as 'week' | 'all-time',
		schedule,
		readsSeries,
		hasDailyReads: dailyReads.length > 0,
		activity
	};
};
