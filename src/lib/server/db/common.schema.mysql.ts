import {
	mysqlTable,
	int,
	varchar,
	boolean,
	timestamp
} from 'drizzle-orm/mysql-core';

// Mirrors a subset of shared ctu_common tables that the publication needs
// for byline metadata (department, program). Owned by the accounts app.

export const department = mysqlTable('department', {
	id: int('id').autoincrement().primaryKey(),
	name: varchar('name', { length: 100 }).notNull(),
	code: varchar('code', { length: 20 }),
	description: varchar('description', { length: 255 }),
	headId: varchar('head_id', { length: 36 }),
	website: varchar('website', { length: 255 }),
	email: varchar('email', { length: 255 }),
	logo: varchar('logo', { length: 255 }),
	isActive: boolean('is_active').notNull().default(true),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
});
