import {
	mysqlTable,
	varchar,
	text,
	timestamp,
	boolean,
	unique,
	index
} from 'drizzle-orm/mysql-core';

export const user = mysqlTable(
	'user',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 191 }).notNull(),
		email: varchar('email', { length: 191 }).notNull(),
		emailVerified: boolean('email_verified').notNull().default(false),
		image: text('image'),
		username: varchar('username', { length: 64 }),
		displayUsername: varchar('display_username', { length: 64 }),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
	},
	(t) => [unique('user_email_unique').on(t.email), unique('user_username_unique').on(t.username)]
);

export const session = mysqlTable(
	'session',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		userId: varchar('user_id', { length: 36 })
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		token: varchar('token', { length: 255 }).notNull(),
		expiresAt: timestamp('expires_at').notNull(),
		ipAddress: varchar('ip_address', { length: 64 }),
		userAgent: text('user_agent'),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
	},
	(t) => [unique('session_token_unique').on(t.token), index('session_user_id_idx').on(t.userId)]
);

export const account = mysqlTable(
	'account',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		userId: varchar('user_id', { length: 36 })
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		accountId: varchar('account_id', { length: 255 }).notNull(),
		providerId: varchar('provider_id', { length: 64 }).notNull(),
		accessToken: text('access_token'),
		refreshToken: text('refresh_token'),
		idToken: text('id_token'),
		accessTokenExpiresAt: timestamp('access_token_expires_at'),
		refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
		scope: text('scope'),
		password: text('password'),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
	},
	(t) => [index('account_user_id_idx').on(t.userId)]
);

export const verification = mysqlTable('verification', {
	id: varchar('id', { length: 36 }).primaryKey(),
	identifier: varchar('identifier', { length: 255 }).notNull(),
	value: text('value').notNull(),
	expiresAt: timestamp('expires_at').notNull(),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
});
