<script lang="ts">
	import './layout.css';
	import { page } from '$app/state';
	import { Menu, X, Search } from '@lucide/svelte';
	import LogoBadge from '$lib/components/LogoBadge.svelte';
	import Wordmark from '$lib/components/Wordmark.svelte';
	import { issueLabel } from '$lib/desk';

	let { data, children } = $props();
	let menuOpen = $state(false);
	let searchOpen = $state(false);
	let searchInput = $state<HTMLInputElement | null>(null);

	function toggleSearch() {
		searchOpen = !searchOpen;
		if (searchOpen) menuOpen = false;
	}

	$effect(() => {
		if (searchOpen) searchInput?.focus();
	});

	// Close the search bar whenever the page changes.
	$effect(() => {
		void page.url.pathname;
		searchOpen = false;
	});

	const isAdminRoute = $derived(page.url.pathname.startsWith('/admin'));
	const isHome = $derived(page.url.pathname === '/');
	// The article page renders its own compact reader bar (design: article frame).
	const isArticle = $derived(page.route.id === '/[category]/[slug]' && !page.error);
	// Design: the utility bar only sits above the front page navbar.
	const showUtility = $derived(isHome);

	const today = new Date();
	const issue = $derived(issueLabel(today, Number(data.settings.volumeStartYear) || 2002));
	const utilityDate = today.toLocaleDateString('en-US', {
		weekday: 'long',
		month: 'long',
		day: 'numeric',
		year: 'numeric'
	});
</script>

<svelte:head>
	<title>Ang Taga — CTU Moalboal Student Publication</title>
</svelte:head>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape' && searchOpen) searchOpen = false;
	}}
/>

{#snippet searchForm(id: string, autofocus: boolean)}
	<form method="GET" action="/search" role="search" class="site-search">
		<label class="sr-only" for={id}>Search Ang Taga</label>
		<Search class="h-4 w-4 shrink-0" aria-hidden="true" style="color:var(--color-muted);" />
		{#if autofocus}
			<input
				{id}
				bind:this={searchInput}
				type="search"
				name="q"
				minlength="2"
				maxlength="100"
				required
				placeholder="Search stories, topics, writers…"
				value={page.url.pathname === '/search' ? (page.url.searchParams.get('q') ?? '') : ''}
			/>
		{:else}
			<input
				{id}
				type="search"
				name="q"
				minlength="2"
				maxlength="100"
				required
				placeholder="Search stories, topics, writers…"
			/>
		{/if}
		<button type="submit" class="abtn abtn-dark min-h-10 sm:min-h-0">Search</button>
	</form>
{/snippet}

{#if !isAdminRoute && !isArticle}
	<header>
		{#if showUtility}
			<!-- Top utility bar -->
			<div
				class="flex items-center justify-between gap-2 overflow-hidden px-4 py-2 text-[9.5px] uppercase sm:px-6 sm:text-[10.5px] lg:px-9"
				style="background:var(--color-shell);color:rgba(255,255,255,0.7);font-family:var(--font-mono);letter-spacing:0.14em;"
			>
				<span class="hidden truncate sm:inline">
					{issue} · {utilityDate} · Moalboal, Cebu
				</span>
				<span class="truncate sm:hidden">{utilityDate}</span>
				<span class="flex shrink-0 items-center gap-2 sm:gap-[18px]">
					{#if data.settings.weather}
						<span class="hidden lg:inline">{data.settings.weather}</span>
					{/if}
					<a href="/newsletter" class="hover:text-white">Subscribe</a>
					{#if data.user}
						<a href="/admin" class="hover:text-white">Editorial</a>
						<form method="POST" action="/logout" class="hidden sm:inline">
							<button type="submit" class="cursor-pointer uppercase hover:text-white"
								>Sign out</button
							>
						</form>
					{:else}
						<a href="/login" class="hover:text-white">Sign in</a>
					{/if}
					{#if data.settings.liveLabel}
						<span class="hidden md:inline" style="color:var(--color-orange)"
							>{data.settings.liveLabel}</span
						>
					{/if}
				</span>
			</div>
		{/if}

		<!-- Main nav (design .navbar) -->
		<div class="navbar">
			<div class="flex min-w-0 items-center {isHome ? 'gap-4' : 'gap-3.5'}">
				{#if !isHome}
					<a href="/" class="abtn abtn-ghost nav-back">← Home</a>
				{/if}
				<a
					href="/"
					class="flex items-center {isHome ? 'gap-4' : 'gap-3.5'}"
					aria-label="Ang Taga home"
				>
					<LogoBadge size={isHome ? 36 : 32} />
					<span
						class="hidden sm:inline"
						style="font-family:var(--font-display);font-weight:600;font-size:{isHome
							? '18px'
							: '16px'};letter-spacing:{isHome ? '0.04em' : '0.05em'};color:var(--color-ink);"
					>
						ANG TAGA
					</span>
				</a>
			</div>

			<nav class="nav-links hidden lg:flex" aria-label="Desks">
				{#if isHome}
					<a href="/" class="active" aria-current="page">Front Page</a>
				{/if}
				{#each data.navCategories as c (c.id)}
					{@const active = page.params.category === c.slug}
					<a href="/{c.slug}" class:active aria-current={active ? 'page' : undefined}>{c.name}</a>
				{/each}
			</nav>

			<div class="flex items-center gap-2.5">
				<button
					type="button"
					aria-label={searchOpen ? 'Close search' : 'Search'}
					aria-expanded={searchOpen}
					aria-controls="site-search-bar"
					class="icon-btn"
					onclick={toggleSearch}
				>
					{#if searchOpen}
						<X class="h-3.5 w-3.5" />
					{:else}
						<Search class="h-3.5 w-3.5" />
					{/if}
				</button>
				{#if data.user}
					<a href="/admin" class="btn btn-primary hidden sm:inline-flex">Editorial</a>
				{:else}
					<a href="/login" class="btn btn-primary hidden sm:inline-flex">Sign in</a>
				{/if}
				<button
					type="button"
					class="icon-btn lg:hidden"
					onclick={() => {
						menuOpen = !menuOpen;
						if (menuOpen) searchOpen = false;
					}}
					aria-label="Toggle menu"
					aria-expanded={menuOpen}
				>
					{#if menuOpen}
						<X class="h-4 w-4" />
					{:else}
						<Menu class="h-4 w-4" />
					{/if}
				</button>
			</div>
		</div>

		{#if searchOpen}
			<div
				id="site-search-bar"
				class="border-b px-4 py-3 sm:px-6 lg:px-9"
				style="border-color:var(--color-line);background:var(--color-paper);"
			>
				{@render searchForm('site-search-input', true)}
			</div>
		{/if}

		{#if menuOpen}
			<nav
				class="flex flex-col border-b px-4 py-2 sm:px-6 lg:hidden"
				style="border-color:var(--color-line);background:var(--color-paper);"
				aria-label="Mobile"
			>
				<div class="py-2">{@render searchForm('mobile-search-input', false)}</div>
				<a href="/" class="py-2.5 text-sm font-medium" onclick={() => (menuOpen = false)}
					>Front Page</a
				>
				{#each data.navCategories as c (c.id)}
					<a href="/{c.slug}" class="py-2.5 text-sm font-medium" onclick={() => (menuOpen = false)}
						>{c.name}</a
					>
				{/each}
				{#if !data.user}
					<a href="/login" class="py-2.5 text-sm font-medium sm:hidden">Sign in</a>
				{:else}
					<a href="/admin" class="py-2.5 text-sm font-medium sm:hidden">Editorial</a>
				{/if}
			</nav>
		{/if}
	</header>
{/if}

<main class="min-h-[60vh]" style="background:var(--color-paper);color:var(--color-ink);">
	{@render children()}
</main>

{#if !isAdminRoute}
	<footer class="mt-3" style="background:var(--color-shell);color:rgba(233,228,216,0.7);">
		<div class="mx-auto max-w-[1600px] px-4 py-9 sm:px-6 lg:px-9">
			<div class="grid gap-9 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
				<div>
					<div class="flex justify-start lg:justify-center">
						<Wordmark height={28} mobileHeight={26} color="#FAF6EE" />
					</div>
					<p class="mt-4 text-[12.5px]" style="line-height:1.6;color:rgba(233,228,216,0.55)">
						The Official Student Publication of Cebu Technological University – Moalboal Campus.
						Independent, student-run since 2002.
					</p>
				</div>

				<div>
					<div
						class="mb-3 text-[10.5px] uppercase"
						style="font-family:var(--font-mono);letter-spacing:0.16em;color:#fff;"
					>
						Desks
					</div>
					<div class="flex flex-col gap-2 text-[13px]">
						{#each data.navCategories as c (c.id)}
							<a href="/{c.slug}" class="hover:text-white">{c.name}</a>
						{/each}
					</div>
				</div>

				<div>
					<div
						class="mb-3 text-[10.5px] uppercase"
						style="font-family:var(--font-mono);letter-spacing:0.16em;color:#fff;"
					>
						About
					</div>
					<div class="flex flex-col gap-2 text-[13px]">
						<a class="hover:text-white" href="/p/masthead">Masthead</a>
						<a class="hover:text-white" href="/p/editorial-policy">Editorial policy</a>
						<a class="hover:text-white" href="/tip">Submit a tip</a>
						<a class="hover:text-white" href="/p/letters">Letters to the editor</a>
					</div>
				</div>

				<div>
					<div
						class="mb-3 text-[10.5px] uppercase"
						style="font-family:var(--font-mono);letter-spacing:0.16em;color:#fff;"
					>
						Follow
					</div>
					<div class="flex flex-col gap-2 text-[13px]">
						<a
							href="https://www.facebook.com/angtagapub"
							target="_blank"
							rel="noopener"
							class="hover:text-white">Facebook</a
						>
						<a
							href="https://www.instagram.com/angtagapub"
							target="_blank"
							rel="noopener"
							class="hover:text-white">Instagram</a
						>
						<a class="hover:text-white" href="/">TikTok</a>
						<a class="hover:text-white" href="/newsletter">Newsletter</a>
					</div>
				</div>
			</div>

			<div
				class="mt-8 flex flex-col gap-2 border-t pt-[18px] text-[11.5px] uppercase sm:flex-row sm:items-center sm:justify-between"
				style="border-color:rgba(255,255,255,0.08);font-family:var(--font-mono);letter-spacing:0.12em;color:rgba(255,255,255,0.4);"
			>
				<span>© {today.getFullYear()} Ang Taga Publication</span>
				<span>angtagapub@gmail.com</span>
			</div>
		</div>
	</footer>
{/if}

<style>
	.site-search {
		display: flex;
		align-items: center;
		gap: 10px;
		max-width: 720px;
		margin: 0 auto;
		padding: 4px 4px 4px 12px;
		border: 1px solid var(--color-line);
		border-radius: 8px;
		background: #fff;
	}
	.site-search:focus-within {
		outline: 2px solid var(--color-orange);
		outline-offset: -1px;
	}
	.site-search input {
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
