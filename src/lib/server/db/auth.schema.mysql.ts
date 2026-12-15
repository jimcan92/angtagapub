import {
	mysqlTable,
	varchar,
	text,
	timestamp,
	boolean,
	int,
	unique,
	index,
	mysqlEnum
} from 'drizzle-orm/mysql-core';

// Central auth tables shared across all CTU apps.
// App-specific fields (role, linkedStudentId, etc.) live in each app's own user_ext table.

export const user = mysqlTable(
	'user',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 191 }).notNull(),
		email: varchar('email', { length: 191 }).notNull(),
		emailVerified: boolean('email_verified').notNull().default(false),
		image: text('image'),
		// username plugin — populated only for student accounts in guidance.
		// NULL for all staff/faculty/supplier accounts.
		username: varchar('username', { length: 64 }),
		displayUsername: varchar('display_username', { length: 64 }),
		// Better Auth admin plugin fields. Sparse for apps that do not use app-level auth roles.
		role: varchar('role', { length: 64 }),
		banned: boolean('banned').default(false),
		banReason: text('ban_reason'),
		banExpires: timestamp('ban_expires'),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
	},
	(t) => [unique('user_email_unique').on(t.email), unique('user_username_unique').on(t.username)]
);

export const users = user;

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
		impersonatedBy: varchar('impersonated_by', { length: 36 }),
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

export const userProfile = mysqlTable('user_profile', {
	userId: varchar('user_id', { length: 36 }).primaryKey().references(() => user.id, { onDelete: 'cascade' }),
	type: mysqlEnum('type', ['guest', 'student', 'employee', 'faculty', 'admin', 'supplier']).notNull().default('guest'),
	linked: boolean('linked').notNull().default(false),
	employeeId: varchar('employee_id', { length: 50 }),
	studentId: varchar('student_id', { length: 50 }),
	departmentId: int('department_id'),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
});

export const appRegistry = mysqlTable(
	'app_registry',
	{
		key: varchar('key', { length: 40 }).primaryKey(),
		name: varchar('name', { length: 100 }).notNull(),
		url: varchar('url', { length: 255 }).notNull(),
		description: text('description'),
		icon: varchar('icon', { length: 64 }),
		isActive: boolean('is_active').notNull().default(true),
		sortOrder: int('sort_order').notNull().default(0),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
	},
	(t) => [index('app_registry_active_sort_idx').on(t.isActive, t.sortOrder)]
);

export const userAppAccess = mysqlTable(
	'user_app_access',
	{
		userId: varchar('user_id', { length: 36 })
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		appKey: varchar('app_key', { length: 40 })
			.notNull()
			.references(() => appRegistry.key, { onDelete: 'cascade' }),
		enabled: boolean('enabled').notNull().default(true),
		assignedBy: varchar('assigned_by', { length: 36 }),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
	},
	(t) => [
		unique('user_app_access_unique').on(t.userId, t.appKey),
		index('user_app_access_user_idx').on(t.userId),
		index('user_app_access_app_idx').on(t.appKey)
	]
);

export const appRoleAccess = mysqlTable(
	'app_role_access',
	{
		role: varchar('role', { length: 40 }).notNull(),
		appKey: varchar('app_key', { length: 40 })
			.notNull()
			.references(() => appRegistry.key, { onDelete: 'cascade' }),
		enabled: boolean('enabled').notNull().default(true),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
	},
	(t) => [
		unique('app_role_access_unique').on(t.role, t.appKey),
		index('app_role_access_role_idx').on(t.role),
		index('app_role_access_app_idx').on(t.appKey)
	]
);

export const verification = mysqlTable('verification', {
	id: varchar('id', { length: 36 }).primaryKey(),
	identifier: varchar('identifier', { length: 255 }).notNull(),
	value: text('value').notNull(),
	expiresAt: timestamp('expires_at').notNull(),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
});
