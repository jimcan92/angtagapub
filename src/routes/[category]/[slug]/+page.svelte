<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDate } from '$lib/utils';
	import { deskTagClass, issueLabel, readMinutesFromHtml } from '$lib/desk';
	import LogoBadge from '$lib/components/LogoBadge.svelte';
	import { MessageSquare, Search, Share2 } from '@lucide/svelte';

	let { data, form } = $props();

	const rendered = $derived(data.article.body);
	const minutes = $derived(readMinutesFromHtml(data.article.body));
	const initials = $derived(
		data.authorName
			.split(' ')
			.map((p: string) => p[0])
			.slice(0, 2)
			.join('')
			.toUpperCase()
	);
	const issue = $derived(
		data.article.publishedAt
			? issueLabel(
					new Date(data.article.publishedAt),
					Number(data.settings.volumeStartYear) || 2002
				)
			: ''
	);

	// "Updated 6h ago" only when the post was edited at least an hour after publishing.
	const updatedLabel = $derived.by(() => {
		const pub = data.article.publishedAt ? new Date(data.article.publishedAt).getTime() : 0;
		const upd = data.article.updatedAt ? new Date(data.article.updatedAt).getTime() : 0;
		if (!pub || !upd || upd - pub < 60 * 60 * 1000) return '';
		const diff = Date.now() - upd;
		const h = Math.floor(diff / 3_600_000);
		if (h < 1) return 'Updated just now';
		if (h < 24) return `Updated ${h}h ago`;
		const d = Math.floor(h / 24);
		if (d < 7) return `Updated ${d}d ago`;
		return `Updated ${formatDate(data.article.updatedAt)}`;
	});

	let commentBody = $state('');

	// Text size (design "A↕" control): cycles the body size.
	const sizes = [17, 19, 21];
	let sizeIndex = $state(1);

	// Reading progress across the article body.
	let bodyEl = $state<HTMLElement | null>(null);
	let progress = $state(0);
	function updateProgress() {
		if (!bodyEl) return;
		const rect = bodyEl.getBoundingClientRect();
		const total = rect.height - window.innerHeight * 0.5;
		const read = -rect.top + window.innerHeight * 0.25;
		progress = Math.min(1, Math.max(0, total > 0 ? read / total : 1));
	}
	$effect(() => {
		if (bodyEl) updateProgress();
	});

	let shareStatus = $state('');
	async function share() {
		const url = window.location.href;
		try {
			if (navigator.share) {
				await navigator.share({ title: data.article.title, url });
				return;
			}
			await navigator.clipboard.writeText(url);
			shareStatus = 'Link copied';
		} catch {
			shareStatus = '';
			return;
		}
		setTimeout(() => (shareStatus = ''), 2500);
	}
</script>

<svelte:head>
	<title>{data.article.title} — Ang Taga</title>
	{#if data.article.excerpt}
		<meta name="description" content={data.article.excerpt} />
	{/if}
</svelte:head>

<svelte:window onscroll={updateProgress} onresize={updateProgress} />

<!-- Reader bar (design article frame: replaces the utility bar + navbar) -->
<header class="reader-bar">
	<div class="navbar lg:px-[60px] lg:py-3">
		<div class="flex min-w-0 items-center gap-3.5">
			<a href="/" class="abtn abtn-ghost nav-back">← Front Page</a>
			<a href="/" class="flex items-center gap-3.5" aria-label="Ang Taga home">
				<LogoBadge size={32} />
				<span
					class="hidden sm:inline"
					style="font-family:var(--font-display);font-weight:600;font-size:16px;letter-spacing:0.05em;color:var(--color-ink);"
				>
					ANG TAGA
				</span>
			</a>
			<div
				class="mx-1.5 hidden h-[18px] w-px lg:block"
				style="background:var(--color-line);"
				aria-hidden="true"
			></div>
			<nav class="nav-links hidden gap-[22px] lg:flex" aria-label="Desks">
				{#each data.navCategories as c (c.id)}
					{@const active = c.slug === data.category.slug}
					<a href="/{c.slug}" class:active aria-current={active ? 'page' : undefined}>{c.name}</a>
				{/each}
			</nav>
		</div>
		<div class="flex items-center gap-2.5">
			<a href="/search" class="icon-btn" aria-label="Search" title="Search">
				<Search class="h-3.5 w-3.5" />
			</a>
			<span class="sr-only" aria-live="polite">{shareStatus}</span>
			<button
				type="button"
				class="btn btn-ghost hidden min-h-10 sm:inline-flex lg:min-h-0"
				onclick={share}
			>
				{shareStatus || 'Share'}
			</button>
			<button
				type="button"
				class="icon-btn text-[13px] font-medium"
				aria-label="Change text size (now {sizes[sizeIndex]}px)"
				title="Text size"
				onclick={() => (sizeIndex = (sizeIndex + 1) % sizes.length)}
			>
				A↕
			</button>
		</div>
	</div>
	<div class="progress-track" aria-hidden="true">
		<div class="progress-fill" style="width:{Math.round(progress * 100)}%"></div>
	</div>
</header>

<!-- Article header -->
<article class="mx-auto max-w-[740px] px-4 pt-10 pb-6 sm:px-9 sm:pt-14">
	<div class="flex flex-wrap items-center gap-2.5">
		<a href="/{data.category.slug}" class="tag {deskTagClass(data.category.slug)}">
			{data.category.name}
		</a>
		{#if issue}
			<span class="kicker" style="color:var(--color-muted);">{issue}</span>
		{/if}
	</div>

	<h1
		class="mt-[22px] text-[34px] sm:text-[44px] lg:text-[52px]"
		style="font-family:var(--font-display);letter-spacing:-0.025em;line-height:1.04;text-wrap:balance;"
	>
		{data.article.title}
	</h1>

	{#if data.article.subtitle}
		<p
			class="mt-[18px] text-lg sm:text-[20px]"
			style="color:var(--color-ink-2);font-family:var(--font-display);font-style:italic;line-height:1.45;"
		>
			{data.article.subtitle}
		</p>
	{/if}

	<div
		class="mt-7 flex items-center gap-3.5 border-b pb-[22px]"
		style="border-color:var(--color-line);"
	>
		{#if data.authorImage}
			<img src={data.authorImage} alt="" class="h-11 w-11 shrink-0 rounded-full object-cover" />
		{:else}
			<div
				class="grid h-11 w-11 shrink-0 place-items-center rounded-full"
				style="background:var(--color-orange-soft);color:var(--color-orange-deep);font-family:var(--font-display);font-weight:600;"
				aria-hidden="true"
			>
				{initials || 'AT'}
			</div>
		{/if}
		<div class="min-w-0 flex-1">
			<div class="text-sm font-medium">{data.authorName}</div>
			<div class="byline">
				Published {formatDate(data.article.publishedAt)}{#if updatedLabel}
					· {updatedLabel}{/if} · {minutes} min read
			</div>
		</div>
		<div class="flex shrink-0 gap-2">
			<button
				type="button"
				class="icon-btn"
				aria-label="Share this article"
				title="Share"
				onclick={share}
			>
				<Share2 class="h-3.5 w-3.5" />
			</button>
			<a href="#comments" class="icon-btn" aria-label="Go to comments" title="Comment">
				<MessageSquare class="h-3.5 w-3.5" />
			</a>
		</div>
	</div>
</article>

<!-- Hero image -->
<figure class="mx-auto max-w-[1080px] px-4 sm:px-9">
	<div
		class="overflow-hidden rounded-md"
		style="aspect-ratio:21/9;background:var(--color-paper-2);"
	>
		{#if data.article.coverImageUrl}
			<img src={data.article.coverImageUrl} alt="" class="h-full w-full object-cover" />
		{:else}
			<div class="placeholder-img orange">photo · {data.article.title}</div>
		{/if}
	</div>
</figure>

<!-- Body -->
<div class="mx-auto max-w-[680px] px-4 pt-11 pb-9 sm:px-9">
	<div bind:this={bodyEl} class="prose-article dropcap" style="font-size:{sizes[sizeIndex]}px;">
		{@html rendered}
	</div>

	{#if data.tags.length}
		<div
			class="mt-9 flex flex-wrap items-center gap-2 border-t pt-5"
			style="border-color:var(--color-line);"
		>
			<span
				class="mr-1 text-[10.5px] uppercase"
				style="font-family:var(--font-mono);letter-spacing:0.14em;color:var(--color-muted);"
				>Topics</span
			>
			{#each data.tags as t (t.slug)}
				<a
					href="/{data.category.slug}?tag={encodeURIComponent(t.slug)}"
					class="tag tag-outline min-h-10 sm:min-h-0">{t.name}</a
				>
			{/each}
		</div>
	{/if}
</div>

<!-- Reactions bar -->
<div class="mx-auto max-w-[680px] px-4 pb-7 sm:px-9">
	<div
		class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white px-[18px] py-3.5 sm:rounded-full"
		style="border-color:var(--color-line);"
	>
		<div
			class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]"
			style="color:var(--color-ink-2);"
		>
			<span class="flex items-center gap-1.5">
				<span aria-hidden="true">🪝</span>
				<b>{data.reactionCount}</b> hooked
			</span>
			<span aria-hidden="true">·</span>
			<span><b>{data.comments.length}</b> comments</span>
		</div>
		<div class="flex gap-1.5">
			<a href="#comments" class="abtn abtn-ghost min-h-10 sm:min-h-0">Reply</a>
			<form method="post" action="?/react" use:enhance>
				<button type="submit" class="abtn abtn-primary min-h-10 sm:min-h-0">Hook this</button>
			</form>
		</div>
	</div>
	{#if form?.error && !data.user}
		<p class="byline mt-2 text-center" style="color:#b3261e;">{form.error}</p>
	{/if}
</div>

<!-- Related -->
{#if data.related.length}
	<section
		class="border-t px-4 py-11 sm:px-9"
		style="background:var(--color-paper-2);border-color:var(--color-line);"
	>
		<div class="mx-auto max-w-[1080px]">
			<div class="section-title">
				More from {data.category.name}
				<a href="/{data.category.slug}" class="all">All {data.category.name} →</a>
			</div>
			<div class="mt-[22px] grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
				{#each data.related as r (r.id)}
					<a
						href="/{r.categorySlug}/{r.slug}"
						class="group flex flex-col gap-2.5 rounded-lg border bg-white p-5"
						style="border-color:var(--color-line-2);"
					>
						<span class="tag {deskTagClass(r.categorySlug)}">{data.category.name}</span>
						<h3
							class="text-[19px] group-hover:opacity-80"
							style="font-family:var(--font-display);letter-spacing:-0.015em;line-height:1.15;"
						>
							{r.title}
						</h3>
						<div class="byline">{r.authorName} · {formatDate(r.publishedAt)}</div>
					</a>
				{/each}
			</div>
		</div>
	</section>
{/if}

<!-- Comments -->
<section id="comments" class="mx-auto max-w-[680px] scroll-mt-20 px-4 py-11 sm:px-9">
	<div class="section-title">
		Comments
		<span class="all">{data.comments.length} total</span>
	</div>

	{#if data.user}
		<form
			method="post"
			action="?/comment"
			class="mt-5 rounded-lg border bg-white p-4"
			style="border-color:var(--color-line);"
			use:enhance={() =>
				async ({ update }) => {
					await update();
					commentBody = '';
				}}
		>
			<textarea
				name="body"
				bind:value={commentBody}
				rows="3"
				maxlength="4000"
				required
				placeholder="Add to the conversation…"
				class="w-full resize-y rounded border px-3 py-2 text-[14px]"
				style="border-color:var(--color-line);font-family:inherit;"
			></textarea>
			<div class="mt-2 flex flex-wrap items-center justify-between gap-2">
				<span class="byline"
					>Posting as <b style="color:var(--color-ink);">{data.user.name}</b></span
				>
				<button type="submit" class="abtn abtn-primary">Post comment</button>
			</div>
			{#if form?.error}
				<p class="mt-2 text-[12px]" style="color:#b3261e;">{form.error}</p>
			{/if}
		</form>
	{:else}
		<p class="byline mt-5">
			<a href="/login" class="underline" style="color:var(--color-orange-deep);">Sign in</a>
			to join the conversation.
		</p>
	{/if}

	{#if data.comments.length === 0}
		<p class="byline mt-6 py-4 text-center">No comments yet. Be the first!</p>
	{:else}
		<ul class="mt-6 space-y-4">
			{#each data.comments as c (c.id)}
				<li class="rounded-lg border bg-white p-5" style="border-color:var(--color-line-2);">
					<div class="flex items-center gap-2.5">
						{#if c.authorImage}
							<img src={c.authorImage} alt="" class="h-8 w-8 rounded-full object-cover" />
						{:else}
							<div
								class="grid h-8 w-8 place-items-center rounded-full text-xs font-semibold"
								style="background:var(--color-orange-soft);color:var(--color-orange-deep);font-family:var(--font-display);"
								aria-hidden="true"
							>
								{(c.authorName?.[0] ?? '?').toUpperCase()}
							</div>
						{/if}
						<span class="text-sm font-medium">{c.authorName}</span>
						<span class="byline">· {formatDate(c.createdAt)}</span>
					</div>
					<p class="mt-2.5 text-[14px]" style="color:var(--color-ink-2);line-height:1.55;">
						{c.body}
					</p>
				</li>
			{/each}
		</ul>
	{/if}
</section>
