<script lang="ts">
	import { formatDate } from '$lib/utils';
	import { deskTagClass } from '$lib/desk';
	import NewsletterForm from '$lib/components/NewsletterForm.svelte';

	let { data } = $props();
	const lead = $derived(data.currentPage === 1 ? data.lead : null);
	const rest = $derived(data.posts);

	function initials(name: string) {
		return name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((w) => w[0]!.toUpperCase())
			.join('');
	}

	const pad2 = (n: number) => String(n).padStart(2, '0');

	function kickerDate(d: Date | string | null) {
		if (!d) return '';
		const date = typeof d === 'string' ? new Date(d) : d;
		const md = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
		return `${md} · ${date.getFullYear()}`;
	}

	function reads(n: number) {
		if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')}k`;
		return String(n);
	}

	function deskHref(opts: { tag?: string | null; sort?: string; page?: number }) {
		const parts: string[] = [];
		if (opts.tag) parts.push(`tag=${encodeURIComponent(opts.tag)}`);
		if (opts.sort && opts.sort !== 'latest') parts.push(`sort=${opts.sort}`);
		if (opts.page && opts.page > 1) parts.push(`page=${opts.page}`);
		return `/${data.category.slug}${parts.length ? `?${parts.join('&')}` : ''}`;
	}

	function pageHref(n: number) {
		return deskHref({ tag: data.activeTag?.slug, sort: data.sort, page: n });
	}

	function sortHref(sort: 'latest' | 'popular') {
		return deskHref({ tag: data.activeTag?.slug, sort });
	}

	function topicHref(slug: string | null) {
		return deskHref({ tag: slug, sort: data.sort });
	}

	// Keep the active topic visible even when it is not among the 10 most used.
	const topics = $derived(
		data.activeTag && !data.topics.some((t) => t.slug === data.activeTag?.slug)
			? [...data.topics, data.activeTag]
			: data.topics
	);

	// 1 … (current-1, current, current+1) … last
	const pages = $derived.by(() => {
		const total = data.pageCount;
		const cur = data.currentPage;
		const out: (number | '…')[] = [];
		for (let n = 1; n <= total; n++) {
			if (n === 1 || n === total || Math.abs(n - cur) <= 1) out.push(n);
			else if (out[out.length - 1] !== '…') out.push('…');
		}
		return out;
	});
</script>

<svelte:head>
	<title>{data.category.name} — Ang Taga</title>
</svelte:head>

<!-- Section header -->
<section class="border-b" style="border-color:var(--color-line);">
	<div
		class="mx-auto grid max-w-[1600px] items-end gap-5 px-4 pt-8 pb-6 sm:gap-6 sm:px-6 sm:pt-10 sm:pb-7 lg:grid-cols-[1fr_auto] lg:px-9"
	>
		<div>
			<div class="kicker">Desk · {pad2(data.deskIndex)} of {pad2(data.deskTotal)}</div>
			<h1
				class="mt-2 text-5xl sm:text-6xl lg:text-[72px]"
				style="font-family:var(--font-display);letter-spacing:-0.03em;line-height:0.95;"
			>
				{data.category.name}
			</h1>
			<p class="mt-3.5 max-w-[560px] text-[16px]" style="color:var(--color-ink-2);">
				{data.category.description ||
					"What's happening on campus, in Moalboal, and across the CTU system — verified, dated, and on the record."}
			</p>
		</div>
		<div class="flex flex-col items-start gap-2.5 lg:items-end">
			<div
				class="text-[11px] uppercase"
				style="font-family:var(--font-mono);letter-spacing:0.14em;color:var(--color-muted);"
			>
				{data.total}
				{data.total === 1 ? 'story' : 'stories'} · {data.activeTag
					? `tagged ${data.activeTag.name}`
					: 'published'}
			</div>
			<div class="flex flex-wrap gap-2">
				<details class="sort-menu relative">
					<summary
						class="abtn abtn-ghost min-h-10 cursor-pointer list-none sm:min-h-0 [&::-webkit-details-marker]:hidden"
					>
						⌄ Sort: {data.sort === 'popular' ? 'Most read' : 'Latest'}
					</summary>
					<div
						class="absolute left-0 z-20 mt-1 flex min-w-[150px] flex-col rounded-md border bg-white py-1 text-[13px] shadow-sm lg:right-0 lg:left-auto"
						style="border-color:var(--color-line);"
					>
						<a
							href={sortHref('latest')}
							class="px-3 py-2.5 hover:bg-[var(--color-paper-2)]"
							aria-current={data.sort === 'latest' ? 'true' : undefined}>Latest</a
						>
						<a
							href={sortHref('popular')}
							class="px-3 py-2.5 hover:bg-[var(--color-paper-2)]"
							aria-current={data.sort === 'popular' ? 'true' : undefined}>Most read</a
						>
					</div>
				</details>
				<a
					href="https://www.facebook.com/angtagapub"
					target="_blank"
					rel="noopener"
					class="abtn abtn-primary min-h-10 sm:min-h-0">Follow us</a
				>
			</div>
		</div>
	</div>
</section>

{#if topics.length}
	<!-- Sub-filter chips (design: Topics) -->
	<nav class="border-b" style="border-color:var(--color-line);" aria-label="Topics">
		<div
			class="mx-auto flex max-w-[1600px] items-center gap-2 overflow-x-auto px-4 py-4 text-[12.5px] sm:px-6 lg:px-9"
		>
			<span
				class="mr-1.5 shrink-0 text-[10.5px] uppercase"
				style="font-family:var(--font-mono);letter-spacing:0.14em;color:var(--color-muted);"
				>Topics</span
			>
			<a
				href={topicHref(null)}
				class="topic-chip"
				class:on={!data.activeTag}
				aria-current={!data.activeTag ? 'page' : undefined}>All</a
			>
			{#each topics as t (t.slug)}
				{@const on = data.activeTag?.slug === t.slug}
				<a
					href={topicHref(t.slug)}
					class="topic-chip"
					class:on
					aria-current={on ? 'page' : undefined}>{t.name}</a
				>
			{/each}
		</div>
	</nav>
{/if}

{#if data.total === 0}
	<div class="mx-auto max-w-[1600px] px-6 py-20 text-center sm:px-9">
		<p class="byline">
			{#if data.activeTag}
				No stories tagged {data.activeTag.name} in this section yet.
				<a href={topicHref(null)} class="underline">See all stories</a>
			{:else}
				No articles in this section yet.
			{/if}
		</p>
	</div>
{:else}
	{#if lead}
		<!-- Featured lead -->
		<a
			href="/{data.category.slug}/{lead.slug}"
			class="group mx-auto grid max-w-[1600px] gap-6 px-4 pt-6 pb-[18px] sm:gap-8 sm:px-6 sm:pt-8 lg:grid-cols-[1.3fr_1fr] lg:px-9"
		>
			<div
				class="overflow-hidden rounded-md"
				style="aspect-ratio:16/9;background:var(--color-paper-2);"
			>
				{#if lead.coverImageUrl}
					<img src={lead.coverImageUrl} alt="" class="h-full w-full object-cover" />
				{:else}
					<div class="placeholder-img orange">photo · {lead.title}</div>
				{/if}
			</div>
			<div class="flex flex-col justify-center">
				<span class="tag {deskTagClass(data.category.slug)}">
					{data.category.name} · Lead
				</span>
				<h2
					class="mt-3 text-2xl group-hover:opacity-80 sm:text-3xl lg:text-[36px]"
					style="font-family:var(--font-display);letter-spacing:-0.02em;line-height:1.05;text-wrap:balance;"
				>
					{lead.title}
				</h2>
				{#if lead.excerpt || lead.subtitle}
					<p class="mt-3.5 text-[15.5px]" style="color:var(--color-ink-2);line-height:1.55;">
						{lead.excerpt ?? lead.subtitle}
					</p>
				{/if}
				<div class="byline mt-4">
					By {lead.authorName} · {formatDate(lead.publishedAt)} · {lead.readMinutes} min read
				</div>
			</div>
		</a>
	{/if}

	<!-- List + sidebar -->
	<section
		class="mx-auto grid max-w-[1600px] gap-8 px-4 pt-5 pb-9 sm:px-6 lg:grid-cols-[1fr_320px] lg:gap-12 lg:px-9"
	>
		<div class="min-w-0">
			<div
				class="border-b-2 pb-3 text-[10.5px] uppercase"
				style="border-color:var(--color-ink);font-family:var(--font-mono);letter-spacing:0.16em;color:var(--color-muted);"
			>
				{data.sort === 'popular' ? 'Most read' : 'Latest'} · Page {data.currentPage} of {data.pageCount}
			</div>

			{#each rest as a (a.id)}
				<a
					href="/{data.category.slug}/{a.slug}"
					class="group flex flex-col gap-4 border-b py-5 sm:gap-6 sm:py-[26px] {a.coverImageUrl
						? 'sm:grid sm:grid-cols-[1fr_180px] sm:items-start lg:grid-cols-[1fr_240px]'
						: ''}"
					style="border-color:var(--color-line);"
				>
					{#if a.coverImageUrl}
						<div
							class="order-first overflow-hidden rounded sm:order-last"
							style="aspect-ratio:4/3;background:var(--color-paper-2);"
						>
							<img src={a.coverImageUrl} alt="" class="h-full w-full object-cover" />
						</div>
					{/if}
					<div class="min-w-0">
						<div class="mb-2.5 flex flex-wrap items-center gap-2.5">
							<span
								class="text-[10.5px] font-semibold uppercase"
								style="font-family:var(--font-mono);letter-spacing:0.18em;color:var(--color-orange-deep);"
							>
								{kickerDate(a.publishedAt)}
							</span>
							{#each a.tags.length ? a.tags.slice(0, 3) : [{ slug: '', name: data.category.name }] as t (t.slug || t.name)}
								<span class="tag tag-outline">{t.name}</span>
							{/each}
						</div>
						<h3
							class="max-w-[620px] text-xl group-hover:opacity-80 sm:text-2xl"
							style="font-family:var(--font-display);letter-spacing:-0.015em;line-height:1.15;text-wrap:balance;"
						>
							{a.title}
						</h3>
						{#if a.excerpt || a.subtitle}
							<p
								class="mt-2.5 max-w-[620px] text-sm"
								style="color:var(--color-ink-2);line-height:1.55;"
							>
								{a.excerpt ?? a.subtitle}
							</p>
						{/if}
						<div class="byline mt-3">
							By {a.authorName} · {a.readMinutes} min read{#if a.viewCount > 0}
								· {reads(a.viewCount)} {a.viewCount === 1 ? 'read' : 'reads'}{/if}
						</div>
					</div>
				</a>
			{:else}
				<p class="byline py-8">No more stories on this desk yet.</p>
			{/each}

			{#if data.pageCount > 1}
				<nav class="mt-7 flex flex-wrap justify-center gap-1.5" aria-label="Pagination">
					<a
						href={pageHref(data.currentPage - 1)}
						class="pager-btn"
						class:disabled={data.currentPage === 1}
						aria-label="Previous page"
						aria-disabled={data.currentPage === 1}>←</a
					>
					{#each pages as n, i (i)}
						{#if n === '…'}
							<span class="pager-btn" aria-hidden="true">…</span>
						{:else}
							<a
								href={pageHref(n)}
								class="pager-btn"
								class:current={n === data.currentPage}
								aria-label="Page {n}"
								aria-current={n === data.currentPage ? 'page' : undefined}>{n}</a
							>
						{/if}
					{/each}
					<a
						href={pageHref(data.currentPage + 1)}
						class="pager-btn"
						class:disabled={data.currentPage === data.pageCount}
						aria-label="Next page"
						aria-disabled={data.currentPage === data.pageCount}>→</a
					>
				</nav>
			{/if}
		</div>

		<aside class="flex flex-col gap-7">
			<div class="rounded-lg p-[22px] text-white" style="background:var(--color-ink);">
				<div
					class="text-[10.5px] uppercase"
					style="font-family:var(--font-mono);letter-spacing:0.18em;color:var(--color-orange);"
				>
					Submit a tip
				</div>
				<h3
					class="mt-2.5 text-[22px] text-white"
					style="font-family:var(--font-display);font-weight:600;letter-spacing:-0.015em;"
				>
					Got something we should look into?
				</h3>
				<p class="mt-2 text-[13px]" style="color:rgba(255,255,255,0.6);line-height:1.5;">
					Anonymous tips are reviewed by two editors. We never publish your name unless you ask.
				</p>
				<a href="/tip" class="btn btn-orange mt-3.5 min-h-10 w-full justify-center"
					>Open tip line →</a
				>
			</div>

			{#if data.contributors.length > 0}
				<div>
					<h2 class="section-title">Desk contributors</h2>
					<ul class="mt-3.5 flex flex-col gap-3">
						{#each data.contributors as person (person.userId)}
							<li class="flex items-center gap-2.5">
								<div
									class="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full text-[13px] font-semibold"
									style="background:var(--color-orange-soft);color:var(--color-orange-deep);"
									aria-hidden="true"
								>
									{initials(person.name)}
								</div>
								<div class="min-w-0">
									<div class="truncate text-[13.5px] font-medium">{person.name}</div>
									<div class="byline">{person.role}</div>
								</div>
							</li>
						{/each}
					</ul>
				</div>
			{/if}

			<div
				id="newsletter"
				class="rounded-lg border p-5"
				style="border-color:var(--color-orange-soft);background:var(--color-orange-pale);"
			>
				<div class="kicker">Newsletter</div>
				<h3 class="mt-2 text-lg" style="letter-spacing:-0.015em;">The Hook · weekly</h3>
				<p class="mt-2 text-[13px]" style="color:var(--color-ink-2);">
					The week's news, condensed. Every Sunday, 6 a.m.
				</p>
				<NewsletterForm id="desk-newsletter-email" />
			</div>
		</aside>
	</section>
{/if}

<style>
	.topic-chip {
		flex-shrink: 0;
		display: inline-flex;
		align-items: center;
		min-height: 40px;
		padding: 6px 12px;
		border-radius: 999px;
		border: 1px solid var(--color-line);
		background: #fff;
		color: var(--color-ink-2);
		white-space: nowrap;
	}
	.topic-chip:hover {
		border-color: var(--color-ink-2);
	}
	.topic-chip.on {
		border-color: var(--color-ink);
		background: var(--color-ink);
		color: #fff;
		font-weight: 500;
	}
	@media (min-width: 640px) {
		.topic-chip {
			min-height: 0;
		}
	}
</style>
