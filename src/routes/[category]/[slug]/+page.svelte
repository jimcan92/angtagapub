<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDate, readingTime } from '$lib/utils';
	import { deskTagClass } from '$lib/desk';

	let { data, form } = $props();

	const rendered = $derived(data.article.body);
	const minutes = $derived(readingTime(data.article.body));
	const initials = $derived(
		data.authorName
			.split(' ')
			.map((p: string) => p[0])
			.slice(0, 2)
			.join('')
			.toUpperCase()
	);
	let commentBody = $state('');
</script>

<svelte:head>
	<title>{data.article.title} — Ang Taga</title>
	{#if data.article.excerpt}
		<meta name="description" content={data.article.excerpt} />
	{/if}
</svelte:head>

<!-- Reading progress hint -->
<div class="h-[3px]" style="background:var(--color-line-2);">
	<div style="width:34%;height:100%;background:var(--color-orange);"></div>
</div>

<!-- Article header -->
<article class="mx-auto max-w-[740px] px-4 pt-8 pb-5 sm:px-6 sm:pt-12 sm:pb-6 lg:px-9">
	<div class="flex items-center gap-3">
		<a href="/{data.category.slug}" class="tag {deskTagClass(data.category.slug)}">
			{data.category.name}
		</a>
		<span
			class="text-[11px] uppercase"
			style="font-family:var(--font-mono);letter-spacing:0.16em;color:var(--color-muted);"
		>
			Ang Taga
		</span>
	</div>

	<h1
		class="headline mt-5 text-3xl sm:text-4xl lg:text-[52px]"
		style="letter-spacing:-0.025em;line-height:1.04;"
	>
		{data.article.title}
	</h1>

	{#if data.article.subtitle}
		<p
			class="mt-4 text-lg sm:text-xl"
			style="color:var(--color-ink-2);font-family:var(--font-display);font-style:italic;line-height:1.45;"
		>
			{data.article.subtitle}
		</p>
	{/if}

	<div
		class="mt-6 flex items-center gap-3 border-b pb-5"
		style="border-color:var(--color-line);"
	>
		{#if data.authorImage}
			<img src={data.authorImage} alt="" class="h-11 w-11 rounded-full object-cover" />
		{:else}
			<div
				class="grid h-11 w-11 place-items-center rounded-full"
				style="background:var(--color-orange-soft);color:var(--color-orange-deep);font-family:var(--font-display);font-weight:600;"
			>
				{initials || 'AT'}
			</div>
		{/if}
		<div class="flex-1">
			<div class="text-sm font-medium">{data.authorName}</div>
			<div class="byline">
				Published {formatDate(data.article.publishedAt)} · {minutes} min read
			</div>
		</div>
	</div>
</article>

<!-- Hero image -->
{#if data.article.coverImageUrl}
	<div class="mx-auto max-w-[1080px] px-6 sm:px-6 lg:px-9">
		<div class="overflow-hidden rounded-md" style="aspect-ratio:21/9;background:var(--color-paper-2);">
			<img src={data.article.coverImageUrl} alt="" class="h-full w-full object-cover" />
		</div>
	</div>
{/if}

<!-- Body -->
<div class="mx-auto max-w-[680px] px-6 pt-10 pb-10 sm:px-6 lg:px-9">
	<div class="prose-article dropcap">
		{@html rendered}
	</div>
</div>

<!-- Reactions bar -->
<div class="mx-auto max-w-[680px] px-4 pb-10 sm:px-6 lg:px-9">
	<div
		class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white px-4 py-3 sm:rounded-full"
		style="border-color:var(--color-line);"
	>
		<div
			class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]"
			style="color:var(--color-ink-2);"
		>
			<span class="flex items-center gap-1.5">
				<span aria-hidden="true">🪝</span>
				<b>{data.reactionCount}</b> hooked
			</span>
			<span class="hidden sm:inline">·</span>
			<span><b>{data.comments.length}</b> comments</span>
		</div>
		<div class="flex gap-2">
			<a href="#comments" class="abtn abtn-ghost">Reply</a>
			<form method="post" action="?/react" use:enhance>
				<button type="submit" class="abtn abtn-primary">Hook this</button>
			</form>
		</div>
	</div>
</div>

<!-- Related -->
{#if data.related.length}
	<section
		class="border-t px-6 py-12 sm:px-6 lg:px-9"
		style="background:var(--color-paper-2);border-color:var(--color-line);"
	>
		<div class="mx-auto max-w-[1080px]">
			<div class="section-title">
				More from {data.category.name}
				<a href="/{data.category.slug}" class="all">All →</a>
			</div>
			<div class="mt-6 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
				{#each data.related as r}
					<a
						href="/{r.categorySlug}/{r.slug}"
						class="flex flex-col gap-3 rounded-lg border bg-white p-5"
						style="border-color:var(--color-line-2);"
					>
						<span class="tag {deskTagClass(r.categorySlug)}">{data.category.name}</span>
						<h3
							class="headline text-lg"
							style="letter-spacing:-0.015em;"
						>
							{r.title}
						</h3>
						<div class="byline">The Editorial Board · {formatDate(r.publishedAt)}</div>
					</a>
				{/each}
			</div>
		</div>
	</section>
{/if}

<!-- Comments -->
<section id="comments" class="mx-auto max-w-[680px] px-6 py-12 sm:px-6 lg:px-9">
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
			use:enhance={() => async ({ update }) => {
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
			<div class="mt-2 flex items-center justify-between">
				<span class="byline">Posting as <b style="color:var(--color-ink);">{data.user.name}</b></span>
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
			{#each data.comments as c}
				<li class="rounded-lg border p-4" style="border-color:var(--color-line);background:#fff;">
					<div class="flex items-center gap-2">
						{#if c.authorImage}
							<img src={c.authorImage} alt="" class="h-8 w-8 rounded-full" />
						{:else}
							<div
								class="grid h-8 w-8 place-items-center rounded-full text-xs font-bold"
								style="background:var(--color-orange);color:#fff;"
							>
								{(c.authorName?.[0] ?? '?').toUpperCase()}
							</div>
						{/if}
						<span class="text-sm font-semibold">{c.authorName}</span>
						<span class="byline text-xs">{formatDate(c.createdAt)}</span>
					</div>
					<p class="mt-2 text-sm" style="color:var(--color-ink-2);">{c.body}</p>
				</li>
			{/each}
		</ul>
	{/if}
</section>
