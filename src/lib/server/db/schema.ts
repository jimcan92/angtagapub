import {
	mysqlTable,
	int,
	varchar,
	text,
	boolean,
	timestamp,
	mysqlEnum,
	unique,
	index,
	date,
	primaryKey,
	mediumtext
} from 'drizzle-orm/mysql-core';
import { relations } from 'drizzle-orm';

export const postStatus = ['draft', 'pending', 'published', 'archived'] as const;
export const memberRole = ['editor', 'writer'] as const;
export const reactionKind = ['like', 'love', 'fire', 'insightful'] as const;
export const tipStatus = ['new', 'reviewing', 'archived'] as const;
export const pageStatus = ['draft', 'published'] as const;

export const category = mysqlTable(
	'category',
	{
		id: int('id').autoincrement().primaryKey(),
		slug: varchar('slug', { length: 64 }).notNull(),
		name: varchar('name', { length: 100 }).notNull(),
		nameEnglish: varchar('name_english', { length: 100 }),
		description: varchar('description', { length: 255 }),
		sortOrder: int('sort_order').notNull().default(0),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
	},
	(t) => [unique('category_slug_unique').on(t.slug)]
);

export const post = mysqlTable(
	'post',
	{
		id: int('id').autoincrement().primaryKey(),
		slug: varchar('slug', { length: 191 }).notNull(),
		title: varchar('title', { length: 255 }).notNull(),
		subtitle: varchar('subtitle', { length: 255 }),
		excerpt: varchar('excerpt', { length: 500 }),
		body: text('body').notNull(),
		coverImageUrl: varchar('cover_image_url', { length: 500 }),
		categoryId: int('category_id')
			.notNull()
			.references(() => category.id),
		authorId: varchar('author_id', { length: 36 }).notNull(),
		status: mysqlEnum('status', postStatus).notNull().default('draft'),
		isFeatured: boolean('is_featured').notNull().default(false),
		featuredRank: int('featured_rank'),
		publishedAt: timestamp('published_at'),
		viewCount: int('view_count').notNull().default(0),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
	},
	(t) => [
		unique('post_slug_unique').on(t.slug),
		index('post_status_idx').on(t.status),
		index('post_category_status_idx').on(t.categoryId, t.status),
		index('post_published_at_idx').on(t.publishedAt)
	]
);

export const comment = mysqlTable(
	'comment',
	{
		id: int('id').autoincrement().primaryKey(),
		postId: int('post_id')
			.notNull()
			.references(() => post.id, { onDelete: 'cascade' }),
		authorId: varchar('author_id', { length: 36 }).notNull(),
		body: text('body').notNull(),
		status: mysqlEnum('comment_status', ['approved', 'hidden']).notNull().default('approved'),
		createdAt: timestamp('created_at').notNull().defaultNow()
	},
	(t) => [index('comment_post_idx').on(t.postId)]
);

export const reaction = mysqlTable(
	'reaction',
	{
		id: int('id').autoincrement().primaryKey(),
		postId: int('post_id')
			.notNull()
			.references(() => post.id, { onDelete: 'cascade' }),
		userId: varchar('user_id', { length: 36 }).notNull(),
		kind: mysqlEnum('kind', reactionKind).notNull(),
		createdAt: timestamp('created_at').notNull().defaultNow()
	},
	(t) => [
		unique('reaction_unique').on(t.postId, t.userId, t.kind),
		index('reaction_post_idx').on(t.postId)
	]
);

export const editorialMember = mysqlTable('editorial_member', {
	userId: varchar('user_id', { length: 36 }).primaryKey(),
	role: mysqlEnum('role', memberRole).notNull().default('writer'),
	displayName: varchar('display_name', { length: 191 }),
	bio: varchar('bio', { length: 500 }),
	joinedAt: timestamp('joined_at').notNull().defaultNow(),
	invitedBy: varchar('invited_by', { length: 36 })
});

export const tip = mysqlTable(
	'tip',
	{
		id: int('id').autoincrement().primaryKey(),
		body: text('body').notNull(),
		contactName: varchar('contact_name', { length: 191 }),
		contactEmail: varchar('contact_email', { length: 191 }),
		isAnonymous: boolean('is_anonymous').notNull().default(false),
		status: mysqlEnum('tip_status', tipStatus).notNull().default('new'),
		handledBy: varchar('handled_by', { length: 36 }),
		handledAt: timestamp('handled_at'),
		createdAt: timestamp('created_at').notNull().defaultNow()
	},
	(t) => [index('tip_status_idx').on(t.status)]
);

export const page = mysqlTable(
	'page',
	{
		id: int('id').autoincrement().primaryKey(),
		slug: varchar('slug', { length: 128 }).notNull(),
		title: varchar('title', { length: 255 }).notNull(),
		body: text('body').notNull(),
		status: mysqlEnum('page_status', pageStatus).notNull().default('draft'),
		updatedBy: varchar('updated_by', { length: 36 }),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
	},
	(t) => [unique('page_slug_unique').on(t.slug)]
);

export const media = mysqlTable('media', {
	id: int('id').autoincrement().primaryKey(),
	url: varchar('url', { length: 500 }).notNull(),
	filename: varchar('filename', { length: 255 }).notNull(),
	mimeType: varchar('mime_type', { length: 100 }).notNull(),
	sizeBytes: int('size_bytes').notNull(),
	width: int('width'),
	height: int('height'),
	uploadedBy: varchar('uploaded_by', { length: 36 }).notNull(),
	createdAt: timestamp('created_at').notNull().defaultNow()
});

export const siteSetting = mysqlTable('site_setting', {
	key: varchar('key', { length: 64 }).primaryKey(),
	value: varchar('value', { length: 500 }).notNull(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
});

// Topic tags (e.g. "USC", "Budget"). Added 2026-12-17.
export const tag = mysqlTable(
	'tag',
	{
		id: int('id').autoincrement().primaryKey(),
		slug: varchar('slug', { length: 64 }).notNull(),
		name: varchar('name', { length: 100 }).notNull(),
		createdAt: timestamp('created_at').notNull().defaultNow()
	},
	(t) => [unique('tag_slug_unique').on(t.slug)]
);

export const postTag = mysqlTable(
	'post_tag',
	{
		postId: int('post_id')
			.notNull()
			.references(() => post.id, { onDelete: 'cascade' }),
		tagId: int('tag_id')
			.notNull()
			.references(() => tag.id, { onDelete: 'cascade' })
	},
	(t) => [primaryKey({ columns: [t.postId, t.tagId] }), index('post_tag_tag_idx').on(t.tagId)]
);

// Reads per post per day (Asia/Manila date). post.view_count stays the all-time total.
export const postViewDaily = mysqlTable(
	'post_view_daily',
	{
		postId: int('post_id')
			.notNull()
			.references(() => post.id, { onDelete: 'cascade' }),
		day: date('day', { mode: 'string' }).notNull(),
		views: int('views').notNull().default(0)
	},
	(t) => [primaryKey({ columns: [t.postId, t.day] }), index('post_view_daily_day_idx').on(t.day)]
);

// Snapshot of a post taken on each save, for the editor's History tab.
export const postRevision = mysqlTable(
	'post_revision',
	{
		id: int('id').autoincrement().primaryKey(),
		postId: int('post_id')
			.notNull()
			.references(() => post.id, { onDelete: 'cascade' }),
		title: varchar('title', { length: 255 }).notNull(),
		subtitle: varchar('subtitle', { length: 255 }),
		excerpt: varchar('excerpt', { length: 500 }),
		body: mediumtext('body').notNull(),
		status: mysqlEnum('status', postStatus).notNull(),
		categoryId: int('category_id'),
		editorId: varchar('editor_id', { length: 36 }).notNull(),
		action: varchar('action', { length: 32 }).notNull().default('save'),
		createdAt: timestamp('created_at').notNull().defaultNow()
	},
	(t) => [index('post_revision_post_idx').on(t.postId, t.createdAt)]
);

export const newsletterSubscriber = mysqlTable(
	'newsletter_subscriber',
	{
		id: int('id').autoincrement().primaryKey(),
		email: varchar('email', { length: 191 }).notNull(),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		unsubscribedAt: timestamp('unsubscribed_at')
	},
	(t) => [unique('newsletter_subscriber_email_unique').on(t.email)]
);

export const postRelations = relations(post, ({ one, many }) => ({
	category: one(category, { fields: [post.categoryId], references: [category.id] }),
	comments: many(comment),
	reactions: many(reaction)
}));

export const categoryRelations = relations(category, ({ many }) => ({
	posts: many(post)
}));

export const commentRelations = relations(comment, ({ one }) => ({
	post: one(post, { fields: [comment.postId], references: [post.id] })
}));

export const reactionRelations = relations(reaction, ({ one }) => ({
	post: one(post, { fields: [reaction.postId], references: [post.id] })
}));

export type Post = typeof post.$inferSelect;
export type Category = typeof category.$inferSelect;
export type Comment = typeof comment.$inferSelect;
export type Reaction = typeof reaction.$inferSelect;
export type EditorialMember = typeof editorialMember.$inferSelect;
export type Tip = typeof tip.$inferSelect;
export type Page = typeof page.$inferSelect;
export type Media = typeof media.$inferSelect;
export type SiteSetting = typeof siteSetting.$inferSelect;
export type Tag = typeof tag.$inferSelect;
export type PostRevision = typeof postRevision.$inferSelect;
export type NewsletterSubscriber = typeof newsletterSubscriber.$inferSelect;
export type PostStatus = (typeof postStatus)[number];
export type MemberRole = (typeof memberRole)[number];
export type ReactionKind = (typeof reactionKind)[number];
export type TipStatus = (typeof tipStatus)[number];
export type PageStatus = (typeof pageStatus)[number];
