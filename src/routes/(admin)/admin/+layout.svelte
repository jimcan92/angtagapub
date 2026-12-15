<script lang="ts">
	import { page } from '$app/state';
	import {
		LayoutDashboard,
		FileText,
		Edit3,
		Inbox,
		Clock,
		MessageSquare,
		Anchor,
		Image,
		Hash,
		Users,
		FileSpreadsheet,
		Settings,
		MoreHorizontal,
		ExternalLink,
		LogOut,
		Menu,
		X
	} from '@lucide/svelte';
	import LogoBadge from '$lib/components/LogoBadge.svelte';

	let { data, children } = $props();
	let mobileNavOpen = $state(false);

	const groups = [
		{
			label: 'Workspace',
			items: [
				{ href: '/admin', label: 'Dashboard', icon: LayoutDashboard, match: 'exact' as const },
				{ href: '/admin/posts', label: 'Posts', icon: FileText },
				{ href: '/admin/posts/new', label: 'Write', icon: Edit3 }
			]
		},
		{
			label: 'Editorial',
			items: [
				{ href: '/admin/queue', label: 'Review queue', icon: Inbox },
				{ href: '/admin/scheduled', label: 'Scheduled', icon: Clock },
				{ href: '/admin/comments', label: 'Comments', icon: MessageSquare },
				{ href: '/admin/tips', label: 'Tip line', icon: Anchor }
			]
		},
		{
			label: 'Library',
			items: [
				{ href: '/admin/media', label: 'Media', icon: Image },
				{ href: '/admin/categories', label: 'Desks & tags', icon: Hash },
				{ href: '/admin/members', label: 'Authors', icon: Users, editorOnly: true }
			]
		},
		{
			label: 'Site',
			items: [
				{ href: '/admin/pages', label: 'Pages', icon: FileSpreadsheet },
				{ href: '/admin/settings', label: 'Settings', icon: Settings }
			]
		}
	];

	const role = $derived(data.role);
	const initials = $derived(
		(data.user?.name ?? 'A T')
			.split(' ')
			.map((p: string) => p[0])
			.slice(0, 2)
			.join('')
			.toUpperCase()
	);

	function isActive(href: string, match?: 'exact') {
		if (match === 'exact') return page.url.pathname === href;
		return page.url.pathname === href || page.url.pathname.startsWith(href + '/');
	}

	// Close drawer when route changes
	$effect(() => {
		page.url.pathname;
		mobileNavOpen = false;
	});
</script>

<div class="min-h-screen md:grid md:grid-cols-[240px_1fr]" style="background:#F6F1E6;font-family:var(--font-sans);">
	<!-- Mobile top bar -->
	<div
		class="flex items-center justify-between px-4 py-3 md:hidden"
		style="background:var(--color-shell);color:#fff;"
	>
		<a href="/admin" class="flex items-center gap-2.5">
			<LogoBadge size={28} />
			<span
				style="font-family:var(--font-display);font-weight:600;font-size:14px;letter-spacing:0.04em;"
			>
				ANG TAGA
			</span>
		</a>
		<button
			type="button"
			class="grid h-9 w-9 place-items-center rounded-md"
			style="background:rgba(255,255,255,0.08);"
			aria-label="Toggle menu"
			onclick={() => (mobileNavOpen = !mobileNavOpen)}
		>
			{#if mobileNavOpen}
				<X class="h-5 w-5" />
			{:else}
				<Menu class="h-5 w-5" />
			{/if}
		</button>
	</div>

	<!-- Sidebar (desktop fixed col + mobile drawer) -->
	{#if mobileNavOpen}
		<button
			type="button"
			class="fixed inset-0 z-40 md:hidden"
			style="background:rgba(0,0,0,0.4);"
			aria-label="Close menu"
			onclick={() => (mobileNavOpen = false)}
		></button>
	{/if}

	<aside
		class="fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col gap-1 overflow-y-auto px-3.5 py-4 transition-transform duration-200 md:relative md:w-auto md:translate-x-0"
		style="background:var(--color-shell);color:#E9E4D8;"
		style:transform={mobileNavOpen ? 'translateX(0)' : 'translateX(-100%)'}
	>
		<a
			href="/admin"
			class="mb-2 flex items-center gap-2.5 border-b px-2 pt-2 pb-4"
			style="border-color:rgba(255,255,255,0.08);"
		>
			<LogoBadge size={34} />
			<div>
				<div
					style="font-family:var(--font-display);font-weight:600;font-size:15px;letter-spacing:0.04em;color:#fff;"
				>
					ANG TAGA
				</div>
				<div
					class="mt-0.5 uppercase"
					style="font-family:var(--font-mono);font-size:9px;letter-spacing:0.18em;color:rgba(255,255,255,0.45);"
				>
					Newsroom · CMS
				</div>
			</div>
		</a>

		{#each groups as g}
			<div>
				<div
					class="px-2 pt-3.5 pb-1.5 uppercase"
					style="font-family:var(--font-mono);font-size:10px;letter-spacing:0.14em;color:rgba(233,228,216,0.45);"
				>
					{g.label}
				</div>
				{#each g.items.filter((it) => !('editorOnly' in it) || !it.editorOnly || role === 'editor') as it}
					{@const Icon = it.icon}
					{@const active = isActive(it.href, (it as { match?: 'exact' }).match)}
					<a
						href={it.href}
						class="mt-0.5 flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition"
						style:background={active ? 'var(--color-orange)' : 'transparent'}
						style:color={active ? '#fff' : 'rgba(233,228,216,0.75)'}
						style:font-weight={active ? 500 : 400}
					>
						<Icon class="h-3.5 w-3.5" />
						<span>{it.label}</span>
					</a>
				{/each}
			</div>
		{/each}

		<div
			class="mt-auto flex items-center gap-2.5 border-t pt-4"
			style="border-color:rgba(255,255,255,0.08);"
		>
			{#if data.user?.image}
				<img src={data.user.image} alt="" class="h-8 w-8 rounded-full object-cover" />
			{:else}
				<div
					class="grid h-8 w-8 place-items-center rounded-full text-xs font-bold text-white"
					style="background:var(--color-orange);"
				>
					{initials}
				</div>
			{/if}
			<div class="min-w-0 flex-1">
				<div class="truncate text-[12.5px] font-medium text-white">{data.user?.name}</div>
				<div class="truncate text-[10.5px]" style="color:rgba(255,255,255,0.5);">
					{role === 'editor' ? 'Editor' : role === 'writer' ? 'Writer' : 'Guest'}
				</div>
			</div>
			<MoreHorizontal class="h-4 w-4" style="color:rgba(255,255,255,0.4);" />
		</div>

		<div class="mt-2 flex justify-between px-1 text-[11px]" style="color:rgba(255,255,255,0.4);">
			<a href="/" class="flex items-center gap-1 hover:text-white">
				<ExternalLink class="h-3 w-3" />
				View site
			</a>
			<form method="POST" action="/logout">
				<button type="submit" class="flex cursor-pointer items-center gap-1 hover:text-white">
					<LogOut class="h-3 w-3" />
					Sign out
				</button>
			</form>
		</div>
	</aside>

	<main
		class="min-w-0 overflow-x-hidden px-4 py-5 sm:px-6 sm:py-6 md:px-8"
		style="background:#F6F1E6;color:var(--color-ink);"
	>
		{@render children()}
	</main>
</div>
