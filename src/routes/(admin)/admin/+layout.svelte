<script lang="ts">
	import '$lib/components/admin/admin.css';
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
	import { initials as toInitials } from '$lib/components/admin/format';

	let { data, children } = $props();
	let mobileNavOpen = $state(false);
	let userMenuOpen = $state(false);

	type NavItem = {
		href: string;
		label: string;
		icon: typeof LayoutDashboard;
		match?: 'exact';
		editorOnly?: boolean;
		badge?: number;
		badgeTitle?: string;
	};

	const groups = $derived<{ label: string; items: NavItem[] }[]>([
		{
			label: 'Workspace',
			items: [
				{ href: '/admin', label: 'Dashboard', icon: LayoutDashboard, match: 'exact' },
				{
					href: '/admin/posts',
					label: 'Posts',
					icon: FileText,
					match: 'exact',
					badge: data.navCounts.posts,
					badgeTitle: 'All posts'
				},
				{ href: '/admin/posts/new', label: 'Write', icon: Edit3 }
			]
		},
		{
			label: 'Editorial',
			items: [
				{
					href: '/admin/queue',
					label: 'Review queue',
					icon: Inbox,
					badge: data.navCounts.pending,
					badgeTitle: 'Stories waiting for review'
				},
				{
					href: '/admin/scheduled',
					label: 'Scheduled',
					icon: Clock,
					badge: data.navCounts.scheduled,
					badgeTitle: 'Stories set to go live later'
				},
				{
					href: '/admin/comments',
					label: 'Comments',
					icon: MessageSquare,
					badge: data.navCounts.commentsWeek,
					badgeTitle: 'Comments in the last 7 days'
				},
				{
					href: '/admin/tips',
					label: 'Tip line',
					icon: Anchor,
					badge: data.navCounts.newTips,
					badgeTitle: 'New tips waiting triage'
				}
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
	]);

	const role = $derived(data.role);
	const initials = $derived(toInitials(data.user?.name) || 'AT');

	// The post editor is a full-bleed screen (own top bar + side panel), like the design.
	const fullBleed = $derived(/^\/admin\/posts\/(new|\d+)\/?$/.test(page.url.pathname));

	function isActive(item: NavItem) {
		const path = page.url.pathname;
		if (item.href === '/admin/posts') {
			// "Posts" covers the list and existing posts; "Write" covers the new-post screen.
			return path === '/admin/posts' || /^\/admin\/posts\/\d+/.test(path);
		}
		if (item.match === 'exact') return path === item.href;
		return path === item.href || path.startsWith(item.href + '/');
	}

	// Close drawer and menus when route changes
	$effect(() => {
		void page.url.pathname;
		mobileNavOpen = false;
		userMenuOpen = false;
	});
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape') {
			mobileNavOpen = false;
			userMenuOpen = false;
		}
	}}
/>

<div class="adm min-h-screen md:grid md:grid-cols-[240px_minmax(0,1fr)]">
	<!-- Mobile top bar -->
	<div
		class="flex items-center justify-between px-4 py-3 md:hidden"
		style="background:#0E0E10;color:#fff;"
	>
		<a href="/admin" class="flex items-center gap-2.5">
			<LogoBadge size={28} />
			<span
				style="font-family:var(--f-display);font-weight:600;font-size:14px;letter-spacing:0.04em;"
			>
				ANG TAGA
			</span>
		</a>
		<button
			type="button"
			class="grid h-10 w-10 place-items-center rounded-md"
			style="background:rgba(255,255,255,0.08);"
			aria-label={mobileNavOpen ? 'Close menu' : 'Open menu'}
			aria-expanded={mobileNavOpen}
			onclick={() => (mobileNavOpen = !mobileNavOpen)}
		>
			{#if mobileNavOpen}
				<X class="h-5 w-5" />
			{:else}
				<Menu class="h-5 w-5" />
			{/if}
		</button>
	</div>

	<!-- Sidebar (desktop sticky column + mobile drawer) -->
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
		class="admin-side fixed inset-y-0 left-0 z-50 w-[260px] overflow-y-auto transition-[translate] duration-200 md:sticky md:top-0 md:h-screen md:w-auto md:translate-x-0"
		class:-translate-x-full={!mobileNavOpen}
		aria-label="Admin navigation"
	>
		<a href="/admin" class="brand">
			<LogoBadge size={34} />
			<div>
				<div
					style="font-family:var(--f-display);font-weight:600;font-size:15px;letter-spacing:0.04em;color:#fff;line-height:1.1;"
				>
					ANG TAGA
				</div>
				<div
					style="font-family:var(--f-mono);font-size:9px;letter-spacing:0.18em;color:rgba(255,255,255,0.45);text-transform:uppercase;margin-top:2px;"
				>
					Newsroom · CMS
				</div>
			</div>
		</a>

		{#each groups as g (g.label)}
			<div>
				<div class="group-label">{g.label}</div>
				{#each g.items.filter((it) => !it.editorOnly || role === 'editor') as it (it.href)}
					{@const Icon = it.icon}
					{@const active = isActive(it)}
					<a href={it.href} class="item" class:active aria-current={active ? 'page' : undefined}>
						<span class="ico"><Icon size={14} strokeWidth={2} /></span>
						<span>{it.label}</span>
						{#if it.badge}
							<span class="badge" title={it.badgeTitle}>{it.badge}</span>
						{/if}
					</a>
				{/each}
			</div>
		{/each}

		<div
			class="relative mt-auto flex items-center gap-2.5"
			style="padding-top:18px;border-top:1px solid rgba(255,255,255,0.08);"
		>
			{#if data.user?.image}
				<img src={data.user.image} alt="" class="h-8 w-8 shrink-0 rounded-full object-cover" />
			{:else}
				<div
					class="grid h-8 w-8 shrink-0 place-items-center rounded-full"
					style="background:var(--orange);font-size:12px;font-weight:600;color:#fff;"
				>
					{initials}
				</div>
			{/if}
			<div class="min-w-0 flex-1">
				<div class="truncate" style="font-size:12.5px;color:#fff;font-weight:500;">
					{data.user?.name}
				</div>
				<div class="truncate" style="font-size:10.5px;color:rgba(255,255,255,0.5);">
					{role === 'editor' ? 'Editor' : role === 'writer' ? 'Writer' : 'Guest'}
				</div>
			</div>
			<button
				type="button"
				class="grid h-9 w-9 shrink-0 place-items-center rounded-md hover:bg-white/10"
				style="color:rgba(255,255,255,0.5);"
				aria-label="Account menu"
				aria-expanded={userMenuOpen}
				onclick={() => (userMenuOpen = !userMenuOpen)}
			>
				<MoreHorizontal size={16} />
			</button>
			{#if userMenuOpen}
				<div class="menu" style="top:auto;bottom:calc(100% + 6px);right:0;" role="menu">
					<a
						href="/"
						class="menu-item"
						style="display:flex;align-items:center;gap:8px;"
						role="menuitem"
					>
						<ExternalLink size={14} /> View site
					</a>
					<form method="POST" action="/logout">
						<button
							type="submit"
							class="menu-item"
							style="display:flex;align-items:center;gap:8px;"
							role="menuitem"
						>
							<LogOut size={14} /> Sign out
						</button>
					</form>
				</div>
			{/if}
		</div>
	</aside>

	<main
		class="min-w-0 overflow-x-hidden"
		class:admin-main={!fullBleed}
		style="background:#F6F1E6;color:var(--ink);"
	>
		{@render children()}
	</main>
</div>

<style>
	.admin-main {
		padding: 20px 16px;
	}
	@media (min-width: 640px) {
		.admin-main {
			padding: 24px 24px;
		}
	}
	@media (min-width: 768px) {
		.admin-main {
			padding: 24px 32px;
		}
	}
</style>
