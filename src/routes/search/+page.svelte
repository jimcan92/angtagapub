<script lang="ts">
	import { Search } from '@lucide/svelte';

	let { data } = $props();

	function kickerDate(d: Date | string | null) {
		if (!d) return '';
		const date = typeof d === 'string' ? new Date(d) : d;
		const md = date.toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			timeZone: 'Asia/Manila'
		});
		const y = date.toLocaleDateString('en-US', { year: 'numeric', timeZone: 'Asia/Manila' });
		return `${md} · ${y}`;
	}

	function reads(n: number) {
		if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')}k`;
		return String(n);
	}

	function pageHref(n: number) {
		const q = `q=${encodeURIComponent(data.q)}`;
		return `/search?${q}${n > 1 ? `&page=${n}` : ''}`;
	}

	const pages = $derived.by(() => {
		const out: (number | '…')[] = [];
		for (let n = 1; n <= data.pageCount; n++) {
			if (n === 1 || n === data.pageCount || Math.abs(n - data.currentPage) <= 1) out.push(n);
			else if (out[out.length - 1] !== '…') out.push('…');
		}
		return out;
	});
</script>

<svelte:head>
	<title>{data.q ? `Search: ${data.q}` : 'Search'} — Ang Taga</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="border-b" style="border-color:var(--color-line);">
	<div class="mx-auto max-w-[1600px] px-4 pt-8 pb-6 sm:px-6 sm:pt-10 sm:pb-7 lg:px-9">
		<div class="kicker">Search</div>
		<h1
			class="mt-2 text-4xl sm:text-5xl"
			style="font-family:var(--font-display);letter-spacing:-0.03em;line-height:0.95;"
		>
			{data.q ? `“${data.q}”` : 'Search the archive'}
		</h1>
		<form method="GET" action="/search" role="search" class="search-box mt-5">
			<label class="sr-only" for="search-page-input">Search Ang Taga</label>
			<Search class="h-4 w-4 shrink-0" aria-hidden="true" style="color:var(--color-muted);" />
			<input
				id="search-page-input"
				type="search"
				name="q"
				value={data.q}
				minlength="2"
				maxlength="100"
				required
				placeholder="Search stories, topics, writers…"
			/>
			<button type="submit" class="abtn abtn-dark min-h-10 sm:min-h-0">Search</button>
		</form>
		{#if data.q}
			<div
				class="mt-4 text-[11px] uppercase"
				style="font-family:var(--font-mono);letter-spacing:0.14em;color:var(--color-muted);"
				aria-live="polite"
			>
				{data.total}
				{data.total === 1 ? 'result' : 'results'}
			</div>
		{:else if data.tooShort}
			<p class="byline mt-4">Type at least 2 characters.</p>
		{/if}
	</div>
</section>

<section class="mx-auto max-w-[1600px] px-4 pt-5 pb-12 sm:px-6 lg:px-9">
	<div class="max-w-[900px]">
		{#if data.q && data.total > 0}
			<div
				class="border-b-2 pb-3 text-[10.5px] uppercase"
				style="border-color:var(--color-ink);font-family:var(--font-mono);letter-spacing:0.16em;color:var(--color-muted);"
			>
				Best matches · Page {data.currentPage} of {data.pageCount}
			</div>
		{/if}

		{#each data.results as a (a.id)}
			<a
				href="/{a.categorySlug}/{a.slug}"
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
						<img src={a.coverImageUrl} alt="" class="h-full w-full object-cover" loading="lazy" />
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
						<span class="tag tag-outline">{a.categoryName}</span>
						{#each a.tags.slice(0, 3) as t (t.slug)}
							<span class="tag tag-outline">{t.name}</span>
						{/each}
					</div>
					<h2
						class="max-w-[620px] text-xl group-hover:opacity-80 sm:text-2xl"
						style="font-family:var(--font-display);letter-spacing:-0.015em;line-height:1.15;text-wrap:balance;"
					>
						{a.title}
					</h2>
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
			{#if data.q}
				<div class="py-16 text-center">
					<p class="byline">No stories match “{data.q}”.</p>
					<p class="mt-2 text-[13px]" style="color:var(--color-ink-2);">
						Try a shorter word, a writer's name, or a topic.
					</p>
				</div>
			{/if}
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
</section>

<style>
	.search-box {
		display: flex;
		align-items: center;
		gap: 10px;
		max-width: 640px;
		padding: 4px 4px 4px 12px;
		border: 1px solid var(--color-line);
		border-radius: 8px;
		background: #fff;
	}
	.search-box:focus-within {
		outline: 2px solid var(--color-orange);
		outline-offset: -1px;
	}
	.search-box input {
		flex: 1;
		min-width: 0;
		min-height: 40px;
		border: 0;
		outline: none;
		background: transparent;
		font: inherit;
		font-size: 15px;
		color: var(--color-ink);
	}
</style>
