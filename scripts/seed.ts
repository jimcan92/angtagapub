// Seed default sections + sample posts so the public site has content immediately.
// Idempotent: skips rows that already exist by slug. Author IDs are placeholders
// ("__seed__") and will be visible as "Editorial Board" until real authors exist.
//
// Run with: pnpm db:seed

import 'dotenv/config';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { eq } from 'drizzle-orm';
import * as schema from '../src/lib/server/db/schema';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
	console.error('DATABASE_URL not set. Did you copy .env.example to .env?');
	process.exit(1);
}

const pool = mysql.createPool(DATABASE_URL);
const db = drizzle(pool, { schema, mode: 'default' });

const SEED_AUTHOR_ID = '__seed__';

const CATEGORIES = [
	{ slug: 'news', name: 'News', nameEnglish: 'News', description: 'Campus and community news, verified and dated.', sortOrder: 1 },
	{ slug: 'opinion', name: 'Opinion', nameEnglish: 'Opinion', description: 'Editorials, columns, and opinion pieces.', sortOrder: 2 },
	{ slug: 'sports', name: 'Sports', nameEnglish: 'Sports', description: 'Athletics and competitions at CTU Moalboal.', sortOrder: 3 },
	{ slug: 'features', name: 'Features', nameEnglish: 'Features', description: 'Stories, profiles, and literary work.', sortOrder: 4 },
	{ slug: 'campus', name: 'Campus', nameEnglish: 'Campus', description: 'Events and happenings at CTU Moalboal Campus.', sortOrder: 5 }
];

const SAMPLE_POSTS = [
	{
		categorySlug: 'news',
		slug: 'student-council-elections-2026',
		title: 'CTU Moalboal student council elections konkluido na, bag-ong officers gipaila',
		subtitle: 'Mga estudyante ng buong campus naghimo ug record-high turnout sa miaging eleksyon.',
		excerpt: 'Niabot ug 78% ang turnout sa duha ka adlaw nga eleksyon — ang pinakataas sukad sa 2019. Among gisukna ang bag-ong council president sa iyang mga unang lakang.',
		coverImageUrl: null,
		isFeatured: true,
		featuredRank: 1,
		body: `<p>Nagsugod sa alas-otso sa buntag sa Lunes ug nahuman sa alas-singko sa hapon sa Martes, ang student council elections sa CTU Moalboal Campus mihatag ug bag-ong dahon sa estudyante leadership. Niabot ug <strong>78%</strong> ang voter turnout — ang pinakataas sukad pa sa pre-pandemic 2019.</p>
<h2>Kinsa ang nidaog</h2>
<p>Si Maria Lourdes "Lulu" Tagaro, BSCS 4-A, mao ang bag-ong council president human sa iyang kampanya nga gibasi sa tulo ka pillar: transparency, mental health, ug academic equity.</p>
<blockquote>"Dili lang nato kinahanglan og leaders nga makasulti — kinahanglan nato og leaders nga maminaw. Mao na akong panaad," sulti ni Tagaro sa iyang victory speech.</blockquote>
<h2>Unsa ang ilang mga lakang</h2>
<ul><li>Reorganize ang council finance committee para sa quarterly audit</li><li>I-launch ang "Lantawan" — student mental wellness check-in program</li><li>I-revive ang campus paper outreach sa nearby barangays</li></ul>
<p>Mosulod sa puwesto ang bag-ong officers sa <strong>July 1, 2026</strong>.</p>`,
		publishedDaysAgo: 1
	},
	{
		categorySlug: 'news',
		slug: 'new-cafeteria-opens',
		title: 'Bag-ong cafeteria sa main building gibuksan; gibalita nga maoy mas barato',
		subtitle: 'Joint project sa OSAS ug supplier para sa affordable student meals.',
		excerpt: 'Naglakip og fixed-price meal sets nga PHP 35 ang main course. Mga estudyante mosaludo sa initiative.',
		coverImageUrl: null,
		isFeatured: true,
		featuredRank: 2,
		body: `<p>Karong semana, opisyal nga gibuksan ang bag-ong cafeteria sa main building. Resulta kini sa tulo ka buwan nga negosasyon tali sa OSAS ug local food suppliers.</p>
<h2>Pricing</h2>
<p>Ang mga meal sets:</p>
<ul><li><strong>PHP 35</strong> — main course (kanon + ulam + sabaw)</li><li><strong>PHP 50</strong> — combo set (main + drink + dessert)</li><li><strong>PHP 20</strong> — snack items (sandwich, lumpia, etc.)</li></ul>
<h2>Reaction sa estudyante</h2>
<p>"Sa kataposan, dili na ko magpa-Grab pag wala koy oras," sulti ni Janrey Llanes, BSE 2-B.</p>
<p>Mosaka ang oras sa cafeteria gikan 6:30 AM hangtod 7:00 PM, Lunes hangtod Sabado.</p>`,
		publishedDaysAgo: 3
	},
	{
		categorySlug: 'opinion',
		slug: 'kalingawan-vs-grado',
		title: 'Kalingawan ba o grado? Ang dilemma sa modernong estudyante',
		subtitle: 'Opinion column ni Editorial Board.',
		excerpt: 'Ang pressure sa academic excellence dili angay mag-cost sa mental wellbeing. Asa ta dapit mu-balanse?',
		coverImageUrl: null,
		isFeatured: true,
		featuredRank: 3,
		body: `<p>Sa miaging semester, gisuwayan namo og pangutana ang mga estudyante sa among kampus: <em>kapila ka nakatulog ug full eight hours sa miaging usa ka semana?</em></p>
<p>Ang resulta makapakurat — <strong>63%</strong> lang ang nakatubag og labaw sa tulo ka gabii. Ang kahimtang sa mental health sa atong mga estudyante grabe na nga deteriorate.</p>
<h2>Asa man ang sayop?</h2>
<p>Dili sayop nga mangandam — pero ang grado dili gyud katumbas sa kinabuhi sa tawo. Ang mga eskwelahan, lakip ang CTU, kinahanglan adunay tinuod nga support system, dili lang seminar tuig-tuig.</p>
<h2>Atong panawagan</h2>
<p>Pagsugod sa mas grabe nga investment sa <strong>student wellness</strong>. Pagsugod sa mas detalyado nga workload audit. Pagsugod sa pagtagad sa estudyante isip tawo, dili gradebook entry.</p>`,
		publishedDaysAgo: 2
	},
	{
		categorySlug: 'sports',
		slug: 'intramurals-2026-recap',
		title: 'Intramurals 2026: BSIT mihakot og overall championship',
		subtitle: 'Lima ka adlaw nga atletika nahuman uban sa BSIT department isip kampyon.',
		excerpt: 'Wala katumbas ang dominasyon sa BSIT sa basketball, volleyball, ug chess. Ang dula nahuman uban sa cultural night.',
		coverImageUrl: null,
		isFeatured: false,
		body: `<p>Lima ka adlaw nga kompetisyon nahuman uban sa <strong>BSIT department</strong> mihakot sa overall championship sa CTU Moalboal Intramurals 2026.</p>
<h2>Highlight games</h2>
<ul><li>Basketball finals: BSIT vs BSCE, 78-62</li><li>Volleyball (women's): BSIT vs BSEd, 3-1</li><li>Chess team: BSIT mihatag og 6 sa 7 ka games</li></ul>
<h2>Cultural night</h2>
<p>Ang dula nahuman sa cultural night nga gi-host sa BSEd students. Ang mga performances naglakip og rondalla, sayaw nga <em>kuradang</em>, ug spoken word.</p>
<p>Sa sunod tuig, sundon ang theme nga "Lakaw, Lihok, Lampos."</p>`,
		publishedDaysAgo: 5
	},
	{
		categorySlug: 'features',
		slug: 'ang-balay-sa-kanto',
		title: 'Ang balay sa kanto',
		subtitle: 'Sugilanon ni Editorial Board.',
		excerpt: 'Usa ka mubo nga istorya bahin sa balay nga gilampang sa mga tubo sa luyo sa CTU gate.',
		coverImageUrl: null,
		isFeatured: false,
		body: `<p>Sa kanto sa Tomas Oppus, dapit sa atong gate, naa'y balay nga dugay na nga way puyo. Pula ang atop, hugaw na ang dingding, ug ang bintana — wala na'y bildo, naa lang gisul-ob nga manila paper nga puti.</p>
<p>Pero matag buntag, sa alas-singko, naa'y kahayag nga mosugat. Gamay ra — sama sa kandila.</p>
<p>Sa una, nakahuna-huna ko nga aksidente lang. Mga lalaki nga naglakaw uli gikan sa hangover. Pero karon, kalim-an na ka adlaw nga akong ginatun-an, ug gilanay gihapon ang kahayag matag adlaw.</p>
<p>Wala koy nahibal-an kinsa ang naa sulod. Pero ako, sa kalit lang, mibati nga adunay nagpaabot sa akoa.</p>`,
		publishedDaysAgo: 7
	},
	{
		categorySlug: 'campus',
		slug: 'campus-wifi-upgrade-q3',
		title: 'CTU Moalboal mag-upgrade og campus wifi sa Q3 2026',
		subtitle: 'Bag-ong fiber backbone gisuod, target nga makatag 1Gbps sa academic buildings.',
		excerpt: 'Konektado ang campus sa bag-ong fiber backbone. Mga estudyante mosaludo, pero gipangutana ang reliability.',
		coverImageUrl: null,
		isFeatured: false,
		body: `<p>Sumala sa MIS Office, sugdan ang installation sa bag-ong fiber backbone sa Hulyo 2026. Target nga makatag og <strong>1 Gbps</strong> sa academic buildings ug <strong>500 Mbps</strong> sa dorms.</p>
<h2>Timeline</h2>
<ul><li><strong>Hulyo</strong>: Site survey + fiber laying</li><li><strong>Agosto</strong>: Equipment installation</li><li><strong>Septyembre</strong>: Testing + soft launch</li><li><strong>Oktubre</strong>: Full rollout sa tanang buildings</li></ul>
<p>Sa miaging tuig, ang campus wifi gi-rate nga 4.2/10 sa student survey. Kining bag-ong upgrade gilantaw nga maoy himuon nga 8/10 ang rating.</p>`,
		publishedDaysAgo: 10
	}
];

async function ensureCategories() {
	for (const c of CATEGORIES) {
		const existing = await db.query.category.findFirst({ where: eq(schema.category.slug, c.slug) });
		if (existing) {
			console.log(`✓ category ${c.slug} exists (id=${existing.id})`);
			continue;
		}
		const [res] = await db.insert(schema.category).values(c).$returningId();
		console.log(`+ category ${c.slug} created (id=${res?.id ?? '?'})`);
	}
}

async function ensurePosts() {
	for (const p of SAMPLE_POSTS) {
		const existing = await db.query.post.findFirst({ where: eq(schema.post.slug, p.slug) });
		if (existing) {
			console.log(`✓ post ${p.slug} exists (id=${existing.id})`);
			continue;
		}
		const cat = await db.query.category.findFirst({
			where: eq(schema.category.slug, p.categorySlug)
		});
		if (!cat) {
			console.warn(`! category ${p.categorySlug} missing for ${p.slug}, skip`);
			continue;
		}
		const publishedAt = new Date(Date.now() - p.publishedDaysAgo * 24 * 60 * 60 * 1000);
		await db.insert(schema.post).values({
			slug: p.slug,
			title: p.title,
			subtitle: p.subtitle,
			excerpt: p.excerpt,
			body: p.body,
			coverImageUrl: p.coverImageUrl,
			categoryId: cat.id,
			authorId: SEED_AUTHOR_ID,
			status: 'published',
			isFeatured: p.isFeatured,
			featuredRank: p.featuredRank ?? null,
			publishedAt
		});
		console.log(`+ post ${p.slug}`);
	}
}

async function main() {
	console.log('Seeding angtagapub …');
	await ensureCategories();
	await ensurePosts();
	console.log('Done.');
	await pool.end();
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
