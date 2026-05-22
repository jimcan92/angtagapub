import { db } from '$lib/server/db';
import { siteSetting } from '$lib/server/db/schema';

const DEFAULTS: Record<string, string> = {
	tagline: 'Hooked on the truth. Anchored in the campus.',
	weather: '',
	liveLabel: '● Live: Campus',
	volumeStartYear: '2002'
};

export type SiteSettings = {
	tagline: string;
	weather: string;
	liveLabel: string;
	volumeStartYear: string;
};

export async function loadSettings(): Promise<SiteSettings> {
	const rows = await db.select().from(siteSetting);
	const map = new Map(rows.map((r) => [r.key, r.value]));
	return {
		tagline: map.get('tagline') ?? DEFAULTS.tagline,
		weather: map.get('weather') ?? DEFAULTS.weather,
		liveLabel: map.get('liveLabel') ?? DEFAULTS.liveLabel,
		volumeStartYear: map.get('volumeStartYear') ?? DEFAULTS.volumeStartYear
	};
}
