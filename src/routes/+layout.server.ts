import { db } from '$lib/server/db';
import { asc } from 'drizzle-orm';
import { category } from '$lib/server/db/schema';
import { loadSettings } from '$lib/server/settings';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const [navCategories, settings] = await Promise.all([
		db
			.select({
				id: category.id,
				slug: category.slug,
				name: category.name,
				nameEnglish: category.nameEnglish
			})
			.from(category)
			.orderBy(asc(category.sortOrder)),
		loadSettings()
	]);

	return {
		navCategories,
		settings,
		user: locals.user ?? null
	};
};
