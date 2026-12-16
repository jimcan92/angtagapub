<script lang="ts">
	import Wordmark from '$lib/components/Wordmark.svelte';
	import { deskTagClass } from '$lib/desk';
	import { formatDate } from '$lib/utils';

	let { data } = $props();

	const hero = $derived(data.featured[0] ?? data.latest[0]);
	const sideRail = $derived(
		(data.featured.length > 1
			? data.featured.slice(1)
			: data.latest.filter((p) => p.id !== hero?.id)
		).slice(0, 3)
	);
	const grid = $derived(
		data.latest.filter((p) => p.id !== hero?.id && !sideRail.some((s) => s.id === p.id)).slice(0, 3)
	);
</script>

{#if !hero}
	<section class="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
		<div class="kicker mb-3">Empty</div>
		<h2 class="headline text-3xl">No articles published yet.</h2>
		<p class="byline mt-4">
			Sign in as an editor to publish the first article on <strong>Ang Taga</strong>.
		</p>
	</section>
{:else}
	<!-- Masthead row -->
	<section
		class="mx-auto flex max-w-[1600px] flex-col items-center gap-3.5 px-4 pt-6 sm:px-6 sm:pt-8 lg:px-9"
	>
		{#if data.settings.tagline}
			<div
				class="text-center text-[10.5px] tracking-[0.22em] break-words uppercase"
				style="font-family:var(--font-mono);color:var(--color-muted);"
			>
				{data.settings.tagline}
			</div>
		{/if}
		<Wordmark mobileHeight={34} height={56} />
		<div
			class="w-full border-b-2 pb-[18px] text-center text-[10px] tracking-[0.22em] break-words uppercase"
			style="font-family:var(--font-mono);color:var(--color-muted);border-color:var(--color-ink);"
		>
			The Official Student Publication · Cebu Technological University – Moalboal Campus
		</div>
	</section>

	<!-- Hero + side rail -->
	<section class="mx-auto max-w-[1600px] px-4 pt-6 sm:px-6 sm:pt-8 lg:px-9">
		<div class="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:gap-10">
			<a href="/{hero.categorySlug}/{hero.slug}" class="group block">
				<div
					class="overflow-hidden rounded-md"
					style="aspect-ratio:16/10;background:var(--color-paper-2);"
				>
					{#if hero.coverImageUrl}
						<img
							src={hero.coverImageUrl}
							alt=""
							class="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
						/>
					{:else}
						<div class="placeholder-img orange">photo · {hero.title}</div>
					{/if}
				</div>

				<span class="tag {deskTagClass(hero.categorySlug)} mt-4">
					{hero.categoryName} · Top Story
				</span>
				<h1
					class="headline mt-3 text-3xl sm:text-4xl lg:text-[44px]"
					style="letter-spacing:-0.02em;line-height:1.05;"
				>
					{hero.title}
				</h1>
				{#if hero.excerpt || hero.subtitle}
					<p
						class="mt-4 max-w-2xl text-base sm:text-lg"
						style="color:var(--color-ink-2);line-height:1.55;"
					>
						{hero.excerpt ?? hero.subtitle}
					</p>
				{/if}
				<div class="byline mt-4 flex flex-wrap items-center gap-3">
					<span>By <strong style="color:var(--color-ink)">Editorial Board</strong></span>
					<span>·</span>
					<time>{formatDate(hero.publishedAt)}</time>
				</div>
			</a>

			<aside
				class="flex flex-col gap-6 lg:border-l lg:pl-7"
				style="border-color:var(--color-line);"
			>
				{#each sideRail as p, i}
					<a
						href="/{p.categorySlug}/{p.slug}"
						class="group block pb-6"
						class:border-b={i < sideRail.length - 1}
						style="border-color:var(--color-line);"
					>
						<span class="tag {deskTagClass(p.categorySlug)}">{p.categoryName}</span>
						<h3
							class="headline mt-2 group-hover:opacity-80"
							style="font-size:{i === 0 ? '22px' : '18px'};letter-spacing:-0.015em;"
						>
							{p.title}
						</h3>
						{#if p.excerpt || p.subtitle}
							<p class="mt-2 text-[13px]" style="color:var(--color-muted);line-height:1.5;">
								{p.excerpt ?? p.subtitle}
							</p>
						{/if}
						{#if i === 0}
							<div class="byline mt-2">{p.categoryName} · {formatDate(p.publishedAt)}</div>
						{/if}
					</a>
				{/each}
			</aside>
		</div>
	</section>

	<!-- "Latest catch" rule -->
	{#if grid.length > 0}
		<section class="mx-auto mt-10 max-w-[1600px] px-4 sm:px-6 lg:mt-12 lg:px-9">
			<div class="flex items-center gap-4">
				<div class="h-px flex-1" style="background:var(--color-ink);"></div>
				<div
					class="text-[10px] uppercase"
					style="font-family:var(--font-mono);letter-spacing:0.24em;color:var(--color-ink-2);"
				>
					Latest Catch · This Week
				</div>
				<div class="h-px flex-1" style="background:var(--color-ink);"></div>
			</div>

			<div class="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
				{#each grid as p, i}
					<a href="/{p.categorySlug}/{p.slug}" class="group flex flex-col gap-3">
						<div
							class="overflow-hidden rounded-md"
							style="aspect-ratio:4/3;background:var(--color-paper-2);"
						>
							{#if p.coverImageUrl}
								<img
									src={p.coverImageUrl}
									alt=""
									class="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
								/>
							{:else}
								<div class="placeholder-img {i === 0 ? 'orange' : i === 2 ? 'dark' : ''}">
									photo · {p.title}
								</div>
							{/if}
						</div>
						<span class="tag {deskTagClass(p.categorySlug)}">{p.categoryName}</span>
						<h3 class="headline text-xl" style="letter-spacing:-0.015em;">{p.title}</h3>
						{#if p.excerpt}
							<p class="line-clamp-3 text-sm" style="color:var(--color-ink-2);line-height:1.5;">
								{p.excerpt}
							</p>
						{/if}
						<div class="byline">{formatDate(p.publishedAt)}</div>
					</a>
				{/each}
			</div>
		</section>
	{/if}

	<!-- Editorial cartoon + Most read -->
	<section
		class="mx-auto mt-10 mb-12 grid max-w-[1600px] gap-8 px-4 sm:px-6 lg:mt-12 lg:mb-16 lg:grid-cols-[1.4fr_1fr] lg:gap-9 lg:px-9"
	>
		<div class="rounded-lg p-5 text-white sm:p-7 lg:p-8" style="background:var(--color-orange);">
			<div
				class="text-[10.5px] uppercase opacity-80"
				style="font-family:var(--font-mono);letter-spacing:0.2em;"
			>
				Editorial Cartoon · This Week
			</div>
			<h2
				class="mt-3 max-w-md text-2xl text-white sm:text-3xl"
				style="font-family:var(--font-display);font-weight:600;letter-spacing:-0.02em;line-height:1.1;"
			>
				What the breakwater learned about us this week.
			</h2>
			<div
				class="mt-5 grid place-items-center rounded-md"
				style="aspect-ratio:16/9;background:rgba(20,20,20,0.18);color:rgba(255,255,255,0.55);font-family:var(--font-mono);font-size:11px;letter-spacing:0.18em;text-transform:uppercase;"
			>
				ILLUSTRATION · By the Art Desk
			</div>
			<div class="mt-4 flex items-center justify-between text-xs">
				<span>A weekly column from the Art desk.</span>
				<a href="/" class="border-b" style="border-color:rgba(255,255,255,0.5)"> View archive → </a>
			</div>
		</div>

		<div>
			<div class="section-title">
				Most Read
				<a class="all" href="/">All →</a>
			</div>
			<div class="mt-4 flex flex-col gap-4">
				{#each data.mostRead as t, i}
					<a href="/{t.categorySlug}/{t.slug}" class="group flex items-start gap-4">
						<div
							style="font-family:var(--font-display);font-size:32px;font-weight:600;color:var(--color-orange);line-height:1;width:32px;"
						>
							{i + 1}
						</div>
						<div>
							<h3
								class="headline group-hover:opacity-80"
								style="font-size:15px;letter-spacing:-0.01em;"
							>
								{t.title}
							</h3>
							<div class="byline mt-1">{t.categoryName} · {formatDate(t.publishedAt)}</div>
						</div>
					</a>
				{:else}
					<div class="byline">No top reads yet. Check back later.</div>
				{/each}
			</div>
		</div>
	</section>
{/if}
