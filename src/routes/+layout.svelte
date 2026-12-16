<script lang="ts">
	import './layout.css';
	import { page } from '$app/state';
	import { Menu, X, Search } from '@lucide/svelte';
	import LogoBadge from '$lib/components/LogoBadge.svelte';

	let { data, children } = $props();
	let menuOpen = $state(false);

	const isAdminRoute = $derived(page.url.pathname.startsWith('/admin'));
	const isHome = $derived(page.url.pathname === '/');

	const today = new Date();
	const volumeStartYear = $derived(Number(data.settings.volumeStartYear) || 2002);
	const volume = $derived(today.getFullYear() - volumeStartYear);
	const issueNo = String(Math.max(1, Math.ceil(((today.getMonth() + 1) * 3) / 4))).padStart(2, '0');
	const utilityDate = today.toLocaleDateString('en-US', {
		weekday: 'long',
		month: 'long',
		day: 'numeric',
		year: 'numeric'
	});

	function toRoman(n: number): string {
		if (!Number.isFinite(n) || n <= 0) return '';
		const pairs: [number, string][] = [
			[1000, 'M'],
			[900, 'CM'],
			[500, 'D'],
			[400, 'CD'],
			[100, 'C'],
			[90, 'XC'],
			[50, 'L'],
			[40, 'XL'],
			[10, 'X'],
			[9, 'IX'],
			[5, 'V'],
			[4, 'IV'],
			[1, 'I']
		];
		let out = '';
		let rem = Math.floor(n);
		for (const [v, s] of pairs) {
			while (rem >= v) {
				out += s;
				rem -= v;
			}
		}
		return out;
	}

	const volumeRoman = $derived(toRoman(volume));
</script>

<svelte:head>
	<title>Ang Taga — CTU Moalboal Student Publication</title>
</svelte:head>

{#if !isAdminRoute}
	<header>
		<!-- Top utility bar -->
		<div
			class="flex items-center justify-between gap-2 overflow-hidden px-4 py-2 text-[9.5px] uppercase sm:px-6 sm:text-[10.5px] lg:px-9"
			style="background:var(--color-shell);color:rgba(255,255,255,0.7);font-family:var(--font-mono);letter-spacing:0.14em;"
		>
			<span class="hidden truncate sm:inline">
				Vol. {volumeRoman} · No. {issueNo} · {utilityDate} · Moalboal, Cebu
			</span>
			<span class="truncate sm:hidden">{utilityDate}</span>
			<span class="flex shrink-0 items-center gap-2 sm:gap-5">
				{#if data.settings.weather}
					<span class="hidden lg:inline">{data.settings.weather}</span>
				{/if}
				{#if data.user}
					<a href="/admin" class="hover:text-white">Editorial</a>
					<form method="POST" action="/logout" class="hidden sm:inline">
						<button type="submit" class="cursor-pointer uppercase hover:text-white">Sign out</button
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

		<!-- Main nav -->
		<div
			class="flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-6 lg:px-9"
			style="background:var(--color-paper);border-color:var(--color-line);"
		>
			<a href="/" class="flex items-center gap-3">
				<LogoBadge size={36} />
				<span
					class="hidden sm:inline"
					style="font-family:var(--font-display);font-weight:600;font-size:18px;letter-spacing:0.04em;color:var(--color-ink);"
				>
					ANG TAGA
				</span>
			</a>

			<nav
				class="hidden items-center gap-6 text-[13px] font-medium lg:flex"
				style="color:var(--color-ink-2)"
			>
				<a
					href="/"
					class="relative py-1.5"
					style:color={isHome ? 'var(--color-orange-deep)' : undefined}
				>
					Front Page
					{#if isHome}
						<span
							class="absolute right-0 -bottom-[2px] left-0 h-[2px]"
							style="background:var(--color-orange)"
						></span>
					{/if}
				</a>
				{#each data.navCategories as c}
					{@const active = page.params.category === c.slug}
					<a
						href="/{c.slug}"
						class="relative py-1.5"
						style:color={active ? 'var(--color-orange-deep)' : undefined}
					>
						{c.name}
						{#if active}
							<span
								class="absolute right-0 -bottom-[2px] left-0 h-[2px]"
								style="background:var(--color-orange)"
							></span>
						{/if}
					</a>
				{/each}
			</nav>

			<div class="flex items-center gap-2">
				<button
					type="button"
					aria-label="Search"
					class="grid h-9 w-9 place-items-center rounded-full border"
					style="border-color:var(--color-line);color:var(--color-ink-2);"
				>
					<Search class="h-4 w-4" />
				</button>
				{#if data.user}
					<a href="/admin" class="btn btn-primary hidden sm:inline-flex">Editorial</a>
				{:else}
					<a href="/login" class="btn btn-primary hidden sm:inline-flex">Sign in</a>
				{/if}
				<button
					class="grid h-9 w-9 place-items-center rounded-full border lg:hidden"
					style="border-color:var(--color-line);color:var(--color-ink-2);"
					onclick={() => (menuOpen = !menuOpen)}
					aria-label="Toggle menu"
				>
					{#if menuOpen}
						<X class="h-4 w-4" />
					{:else}
						<Menu class="h-4 w-4" />
					{/if}
				</button>
			</div>
		</div>

		{#if menuOpen}
			<nav
				class="flex flex-col gap-2 border-b px-6 py-4 lg:hidden"
				style="border-color:var(--color-line);background:var(--color-paper);"
			>
				<a href="/" class="text-sm font-medium">Front Page</a>
				{#each data.navCategories as c}
					<a href="/{c.slug}" class="text-sm font-medium">{c.name}</a>
				{/each}
			</nav>
		{/if}
	</header>
{/if}

<main class="min-h-[60vh]" style="background:var(--color-paper);color:var(--color-ink);">
	{@render children()}
</main>

{#if !isAdminRoute}
	<footer style="background:var(--color-shell);color:rgba(233,228,216,0.7);">
		<div class="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 sm:py-12 lg:px-9">
			<div class="grid gap-9 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
				<div>
					<div class="flex items-center gap-3">
						<LogoBadge size={32} />
						<span
							style="font-family:var(--font-display);font-weight:600;font-size:22px;letter-spacing:0.04em;color:#FAF6EE;"
						>
							ANG TAGA
						</span>
					</div>
					<p class="mt-4 text-[13px] leading-relaxed" style="color:rgba(233,228,216,0.55)">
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
						{#each data.navCategories as c}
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
						<a class="hover:text-white" href="/">Newsletter</a>
					</div>
				</div>
			</div>

			<div
				class="mt-8 flex items-center justify-between border-t pt-4 text-[11.5px] uppercase"
				style="border-color:rgba(255,255,255,0.08);font-family:var(--font-mono);letter-spacing:0.12em;color:rgba(255,255,255,0.4);"
			>
				<span>© {today.getFullYear()} Ang Taga Publication</span>
				<span>angtagapub@gmail.com</span>
			</div>
		</div>
	</footer>
{/if}
