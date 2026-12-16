<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { deskColor } from '$lib/desk';
	import { MoreHorizontal, X } from '@lucide/svelte';
	import {
		compact,
		displayStatus,
		fmtDateTime,
		relTime,
		type DisplayStatus
	} from '$lib/components/admin/format';

	let { data, form } = $props();

	const isEditor = $derived(data.role === 'editor');
	const now = $derived(data.now);
	const PAGE_SIZE = 12;

	type Row = (typeof data.posts)[number] & { ds: DisplayStatus };
	const rows = $derived<Row[]>(
		data.posts.map((p) => ({ ...p, ds: displayStatus(p.status, p.publishedAt, data.now) }))
	);

	// Bulk selection (editor-only). Only rows visible under the current filter count as selected.
	let selected = $state<number[]>([]);
	type BulkMode = 'move' | 'reassign' | 'archive' | 'publish' | 'tag';
	let bulkMode = $state<BulkMode | null>(null);
	let bulkIds = $state<number[]>([]);
	let bulkBusy = $state(false);
	let bulkDialog = $state<HTMLDialogElement | null>(null);
	let moveCategoryId = $state('');
	let reassignAuthorId = $state('');
	let bulkTagName = $state('');

	type Tab = 'all' | 'published' | 'review' | 'scheduled' | 'draft' | 'archived';
	let activeTab = $state<Tab>('all');
	let q = $state(untrack(() => page.url.searchParams.get('q') ?? ''));
	let desk = $state('all');
	let author = $state('all');
	// ?tag=slug preselects the tag filter.
	let tagFilter = $state(untrack(() => page.url.searchParams.get('tag') ?? 'all'));
	type DateRange = 'all' | 'year' | '30d' | '7d';
	let dateRange = $state<DateRange>('all');
	const views = ['list', 'grid'] as const;
	let view = $state<(typeof views)[number]>('list');
	let pageNo = $state(1);
	let openMenu = $state<number | null>(null);
	// Row menus are position:fixed so the table's scroll container does not clip them.
	let menuPos = $state({ top: 0, right: 0 });

	function toggleMenu(id: number, btn: HTMLElement) {
		if (openMenu === id) {
			openMenu = null;
			return;
		}
		const r = btn.getBoundingClientRect();
		menuPos = { top: r.bottom + 6, right: window.innerWidth - r.right };
		openMenu = id;
	}

	const dateLabels: Record<DateRange, string> = {
		all: 'All time',
		year: 'This year',
		'30d': 'Last 30 days',
		'7d': 'Last 7 days'
	};

	const authorOptions = $derived(
		Array.from(new Set(data.posts.map((p) => p.authorName))).sort((a, b) => a.localeCompare(b))
	);

	function inRange(p: Row) {
		if (dateRange === 'all') return true;
		const t = new Date((p.publishedAt ?? p.updatedAt) as Date).getTime();
		if (dateRange === 'year') return new Date(t).getFullYear() === new Date(now).getFullYear();
		const days = dateRange === '30d' ? 30 : 7;
		return t >= now - days * 86400000;
	}

	const filtered = $derived(
		rows.filter((p) => {
			if (activeTab !== 'all' && p.ds !== activeTab) return false;
			if (desk !== 'all' && String(p.categoryId) !== desk) return false;
			if (author !== 'all' && p.authorName !== author) return false;
			if (tagFilter !== 'all' && !p.tags.some((t) => t.slug === tagFilter)) return false;
			if (!inRange(p)) return false;
			if (q.trim()) {
				const needle = q.trim().toLowerCase();
				return (
					p.title.toLowerCase().includes(needle) ||
					p.slug.toLowerCase().includes(needle) ||
					p.authorName.toLowerCase().includes(needle) ||
					p.categoryName.toLowerCase().includes(needle) ||
					p.tags.some((t) => t.name.toLowerCase().includes(needle))
				);
			}
			return true;
		})
	);

	const pageCount = $derived(Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
	const current = $derived(Math.min(pageNo, pageCount));
	const pageRows = $derived(filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE));
	const pageButtons = $derived.by(() => {
		const out: (number | '…')[] = [];
		for (let i = 1; i <= pageCount; i++) {
			if (i === 1 || i === pageCount || Math.abs(i - current) <= 1) out.push(i);
			else if (out[out.length - 1] !== '…') out.push('…');
		}
		return out;
	});

	function resetPage() {
		pageNo = 1;
	}

	const tabs = $derived([
		{ k: 'all' as const, l: 'All', n: data.counts.all },
		{ k: 'published' as const, l: 'Published', n: data.counts.published },
		{ k: 'review' as const, l: 'In review', n: data.counts.pending },
		{ k: 'scheduled' as const, l: 'Scheduled', n: data.counts.scheduled },
		{ k: 'draft' as const, l: 'Drafts', n: data.counts.drafts },
		{ k: 'archived' as const, l: 'Archived', n: data.counts.archived }
	]);

	const visibleIds = $derived(new Set(filtered.map((p) => p.id)));
	const selection = $derived(selected.filter((id) => visibleIds.has(id)));
	const allSelected = $derived(filtered.length > 0 && selection.length === filtered.length);
	const someSelected = $derived(selection.length > 0 && !allSelected);

	function toggleAll(checked: boolean) {
		selected = checked ? filtered.map((p) => p.id) : [];
	}

	function toggleOne(id: number, checked: boolean) {
		selected = checked ? [...selected, id] : selected.filter((x) => x !== id);
	}

	const bulkCopy: Record<BulkMode, { title: string; action: string; submit: string }> = {
		move: { title: 'Move to desk', action: '?/bulkMove', submit: 'Move posts' },
		reassign: { title: 'Reassign author', action: '?/bulkReassign', submit: 'Reassign' },
		archive: { title: 'Archive posts', action: '?/bulkArchive', submit: 'Archive' },
		publish: { title: 'Publish all', action: '?/bulkPublish', submit: 'Publish' },
		tag: { title: 'Add tag', action: '?/bulkAddTag', submit: 'Add tag' }
	};

	function openBulk(mode: BulkMode, ids: number[] = selection) {
		bulkMode = mode;
		bulkIds = [...ids];
		moveCategoryId = '';
		reassignAuthorId = '';
		bulkTagName = '';
		openMenu = null;
		bulkDialog?.showModal();
	}

	function closeBulk() {
		bulkDialog?.close();
	}

	function plural(n: number) {
		return `${n} ${n === 1 ? 'post' : 'posts'}`;
	}

	const statusText: Record<DisplayStatus, string> = {
		draft: 'Draft',
		review: 'Review',
		scheduled: 'Scheduled',
		published: 'Published',
		archived: 'Archived'
	};

	function dateText(p: Row) {
		if (p.ds === 'published' || p.ds === 'scheduled') return fmtDateTime(p.publishedAt);
		if (p.ds === 'review') return `Updated ${relTime(p.updatedAt, now)}`;
		return `Edited ${relTime(p.updatedAt, now)}`;
	}

	function thumbBg(slug: string) {
		const c = deskColor(slug);
		return `linear-gradient(135deg, color-mix(in srgb, ${c} 20%, transparent), color-mix(in srgb, ${c} 40%, transparent))`;
	}

	function csvCell(v: string | number) {
		const s = String(v);
		return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
	}

	function exportCsv() {
		const head = ['Title', 'Slug', 'Desk', 'Author', 'Status', 'Date', 'Reads', 'Comments'];
		const lines = filtered.map((p) =>
			[
				p.title,
				p.slug,
				p.categoryName,
				p.authorName,
				statusText[p.ds],
				p.publishedAt ? new Date(p.publishedAt).toISOString() : '',
				p.viewCount,
				p.commentCount
			]
				.map(csvCell)
				.join(',')
		);
		const blob = new Blob([[head.join(','), ...lines].join('\n')], {
			type: 'text/csv;charset=utf-8'
		});
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `ang-taga-posts-${new Date().toISOString().slice(0, 10)}.csv`;
		a.click();
		URL.revokeObjectURL(a.href);
	}
</script>

<svelte:window
	onclick={(e) => {
		if (openMenu !== null && !(e.target as HTMLElement).closest('.rowmenu')) openMenu = null;
	}}
	onkeydown={(e) => {
		if (e.key === 'Escape') openMenu = null;
	}}
	onscroll={() => (openMenu = null)}
	onresize={() => (openMenu = null)}
/>

<svelte:head><title>Posts · Ang Taga CMS</title></svelte:head>

<!-- Header -->
<header class="admin-header">
	<div class="min-w-0">
		<div class="kicker">Library · {data.counts.all} stories</div>
		<h1 class="admin-title">Posts</h1>
		<p class="admin-sub">All stories across desks · {dateLabels[dateRange]}</p>
	</div>
	<div class="flex flex-wrap gap-2.5">
		<button type="button" class="abtn ghost" onclick={exportCsv} disabled={filtered.length === 0}>
			Export CSV
		</button>
		<a href="/admin/posts/new" class="abtn primary">+ New post</a>
	</div>
</header>

{#if form?.bulk}
	<div class="notice ok" style="margin-bottom:14px;" role="status">{form.bulk}</div>
{:else if form?.error}
	<div class="notice err" style="margin-bottom:14px;" role="alert">{form.error}</div>
{/if}

<!-- Status tabs (scroll sideways on mobile) -->
<div class="-mx-4 overflow-x-auto sm:mx-0" style="margin-bottom:14px;">
	<div
		class="flex min-w-max px-4 sm:px-0"
		style="border-bottom:1px solid var(--line);"
		role="tablist"
		aria-label="Filter by status"
	>
		{#each tabs as t (t.k)}
			{@const active = activeTab === t.k}
			<button
				type="button"
				role="tab"
				aria-selected={active}
				onclick={() => {
					activeTab = t.k;
					resetPage();
				}}
				class="flex shrink-0 items-center"
				style="padding:10px 18px;font-size:13px;font-weight:500;gap:8px;margin-bottom:-1px;min-height:40px;color:{active
					? 'var(--ink)'
					: 'var(--muted)'};border-bottom:2px solid {active ? 'var(--orange)' : 'transparent'};"
			>
				{t.l}
				<span
					style="font-family:var(--f-mono);font-size:10.5px;padding:1px 6px;border-radius:3px;background:{active
						? 'var(--orange-soft)'
						: 'var(--paper-2)'};color:{active ? 'var(--orange-deep)' : 'var(--muted)'};"
				>
					{t.n}
				</span>
			</button>
		{/each}
	</div>
</div>

<!-- Filter row -->
<div class="flex flex-wrap items-center gap-2" style="margin-bottom:14px;">
	<div class="searchbox w-full sm:max-w-[320px] sm:flex-1" style="border-radius:7px;">
		<span aria-hidden="true">⌕</span>
		<input
			type="search"
			bind:value={q}
			oninput={resetPage}
			placeholder="Search title, byline, desk, tag…"
			aria-label="Search posts"
		/>
	</div>

	<label class="chip abtn ghost">
		<span aria-hidden="true"
			>⌄ Desk: {data.categories.find((c) => String(c.id) === desk)?.name ?? 'All'}</span
		>
		<select bind:value={desk} onchange={resetPage} aria-label="Filter by desk">
			<option value="all">All desks</option>
			{#each data.categories as c (c.id)}
				<option value={String(c.id)}>{c.name}</option>
			{/each}
		</select>
	</label>
	<label class="chip abtn ghost">
		<span aria-hidden="true">⌄ Author: {author === 'all' ? 'All' : author}</span>
		<select bind:value={author} onchange={resetPage} aria-label="Filter by author">
			<option value="all">All authors</option>
			{#each authorOptions as a (a)}
				<option value={a}>{a}</option>
			{/each}
		</select>
	</label>
	{#if data.tagOptions.length || tagFilter !== 'all'}
		<label class="chip abtn ghost">
			<span aria-hidden="true"
				>⌄ Tag: {tagFilter === 'all'
					? 'All'
					: (data.tagOptions.find((t) => t.slug === tagFilter)?.name ?? tagFilter)}</span
			>
			<select bind:value={tagFilter} onchange={resetPage} aria-label="Filter by tag">
				<option value="all">All tags</option>
				{#if tagFilter !== 'all' && !data.tagOptions.some((t) => t.slug === tagFilter)}
					<option value={tagFilter}>{tagFilter}</option>
				{/if}
				{#each data.tagOptions as t (t.slug)}
					<option value={t.slug}>{t.name}</option>
				{/each}
			</select>
		</label>
	{/if}
	<label class="chip abtn ghost">
		<span aria-hidden="true">⌄ Date: {dateLabels[dateRange]}</span>
		<select bind:value={dateRange} onchange={resetPage} aria-label="Filter by date">
			{#each Object.entries(dateLabels) as [k, l] (k)}
				<option value={k}>{l}</option>
			{/each}
		</select>
	</label>

	<div
		class="ml-auto hidden md:flex"
		style="gap:4px;padding:3px;background:var(--paper-2);border-radius:6px;"
		role="group"
		aria-label="View"
	>
		{#each views as v (v)}
			<button
				type="button"
				aria-pressed={view === v}
				onclick={() => (view = v)}
				style="padding:5px 9px;border-radius:4px;font-size:11px;font-family:var(--f-mono);letter-spacing:0.1em;text-transform:uppercase;background:{view ===
				v
					? '#fff'
					: 'transparent'};color:{view === v ? 'var(--ink)' : 'var(--muted)'};"
			>
				{v}
			</button>
		{/each}
	</div>
</div>

{#snippet rowMenu(p: Row)}
	<div class="rowmenu relative inline-block">
		<button
			type="button"
			class="icon-btn"
			aria-label="Actions for “{p.title}”"
			aria-expanded={openMenu === p.id}
			onclick={(e) => toggleMenu(p.id, e.currentTarget)}
		>
			<MoreHorizontal size={16} />
		</button>
		{#if openMenu === p.id}
			<div
				class="menu"
				style="position:fixed;top:{menuPos.top}px;right:{menuPos.right}px;"
				role="menu"
			>
				<a href="/admin/posts/{p.id}" class="menu-item" role="menuitem">Edit</a>
				{#if p.ds === 'published'}
					<a
						href="/{p.categorySlug}/{p.slug}"
						target="_blank"
						rel="noopener"
						class="menu-item"
						role="menuitem">View on site ↗</a
					>
				{/if}
				{#if isEditor}
					{#if p.status !== 'published'}
						<button
							type="button"
							class="menu-item"
							role="menuitem"
							onclick={() => openBulk('publish', [p.id])}>Publish</button
						>
					{/if}
					<button
						type="button"
						class="menu-item"
						role="menuitem"
						onclick={() => openBulk('move', [p.id])}>Move to desk</button
					>
					{#if p.status !== 'archived'}
						<button
							type="button"
							class="menu-item danger"
							role="menuitem"
							onclick={() => openBulk('archive', [p.id])}>Archive</button
						>
					{/if}
				{/if}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet card(p: Row)}
	<div
		class="flex items-start gap-3 rounded-[10px] bg-white p-4"
		style="border:1px solid var(--line-2);"
	>
		{#if p.coverImageUrl}
			<img src={p.coverImageUrl} alt="" class="thumb" style="width:56px;height:56px;" />
		{:else}
			<div class="thumb" style="width:56px;height:56px;background:{thumbBg(p.categorySlug)};"></div>
		{/if}
		<div class="min-w-0 flex-1">
			<a href="/admin/posts/{p.id}" class="font-medium hover:underline" style="color:var(--ink);">
				{p.title}
			</a>
			<div
				class="truncate"
				style="font-size:11px;color:var(--muted);font-family:var(--f-mono);letter-spacing:0.05em;margin-top:2px;"
			>
				/{p.slug}
			</div>
			<div class="flex flex-wrap items-center" style="gap:8px;margin-top:8px;font-size:12px;">
				<span class="inline-flex items-center" style="gap:6px;">
					<span class="dot" style="background:{deskColor(p.categorySlug)};"></span>
					{p.categoryName}
				</span>
				<span class="status {p.ds}">{statusText[p.ds]}</span>
				<span style="color:var(--muted);">{p.authorName}</span>
			</div>
			<div
				class="flex justify-between"
				style="margin-top:6px;font-size:11px;color:var(--muted);font-family:var(--f-mono);"
			>
				<span>{dateText(p)}</span>
				<span style="color:var(--ink);">
					{p.viewCount > 0 ? compact(p.viewCount) : '—'} reads · {p.commentCount} comm.
				</span>
			</div>
		</div>
		{@render rowMenu(p)}
	</div>
{/snippet}

<!-- Cards: always on small screens, and the GRID view on desktop -->
<div class="flex flex-col gap-2 md:hidden">
	{#each pageRows as p (p.id)}
		{@render card(p)}
	{:else}
		<p class="empty">No posts match these filters.</p>
	{/each}
</div>
{#if view === 'grid'}
	<div class="hidden gap-3 md:grid md:grid-cols-2 xl:grid-cols-3">
		{#each pageRows as p (p.id)}
			{@render card(p)}
		{:else}
			<p class="empty md:col-span-2 xl:col-span-3">No posts match these filters.</p>
		{/each}
	</div>
{/if}

<!-- Table (LIST view, md+) -->
<div
	class="panel"
	style="padding:0;"
	class:md-table={view === 'list'}
	class:list-hidden={view === 'grid'}
>
	{#if view === 'list'}
		<div class="overflow-x-auto">
			<table class="tbl" style="min-width:900px;">
				<thead>
					<tr>
						<th style="width:32px;padding-left:18px;">
							{#if isEditor}
								<input
									type="checkbox"
									aria-label="Select all filtered posts"
									checked={allSelected}
									indeterminate={someSelected}
									disabled={filtered.length === 0}
									onchange={(e) => toggleAll(e.currentTarget.checked)}
								/>
							{/if}
						</th>
						<th>Title</th>
						<th style="width:110px;">Desk</th>
						<th style="width:150px;">Author</th>
						<th style="width:120px;">Status</th>
						<th style="width:160px;">Date</th>
						<th style="width:90px;text-align:right;">Reads</th>
						<th style="width:70px;text-align:right;">Comm.</th>
						<th style="width:48px;padding-right:18px;"><span class="sr-only">Actions</span></th>
					</tr>
				</thead>
				<tbody>
					{#each pageRows as p (p.id)}
						<tr>
							<td style="padding-left:18px;">
								{#if isEditor}
									<input
										type="checkbox"
										aria-label="Select “{p.title}”"
										checked={selection.includes(p.id)}
										onchange={(e) => toggleOne(p.id, e.currentTarget.checked)}
									/>
								{/if}
							</td>
							<td>
								<div class="flex items-center" style="gap:12px;">
									{#if p.coverImageUrl}
										<img src={p.coverImageUrl} alt="" class="thumb" loading="lazy" />
									{:else}
										<div class="thumb" style="background:{thumbBg(p.categorySlug)};"></div>
									{/if}
									<div class="flex min-w-0 flex-col" style="gap:2px;">
										<a
											href="/admin/posts/{p.id}"
											class="flex items-center hover:underline"
											style="font-weight:500;color:var(--ink);gap:8px;max-width:380px;"
										>
											{#if p.ds === 'review'}
												<span class="dot" title="Waiting for review"></span>
											{/if}
											<span class="truncate">{p.title}</span>
										</a>
										<span
											class="truncate"
											style="font-size:11px;color:var(--muted);font-family:var(--f-mono);letter-spacing:0.08em;max-width:380px;"
										>
											/{p.slug}
										</span>
									</div>
								</div>
							</td>
							<td>
								<span class="inline-flex items-center" style="gap:6px;font-size:12px;">
									<span class="dot" style="background:{deskColor(p.categorySlug)};"></span>
									{p.categoryName}
								</span>
							</td>
							<td style="color:var(--ink-2);">{p.authorName}</td>
							<td><span class="status {p.ds}">{statusText[p.ds]}</span></td>
							<td
								style="color:var(--muted);font-family:var(--f-mono);font-size:11.5px;letter-spacing:0.05em;"
							>
								{dateText(p)}
							</td>
							<td
								style="text-align:right;font-family:var(--f-mono);font-size:12px;color:var(--ink);"
							>
								{p.viewCount > 0 ? compact(p.viewCount) : '—'}
							</td>
							<td
								style="text-align:right;font-family:var(--f-mono);font-size:12px;color:{p.commentCount >
								0
									? 'var(--ink)'
									: 'var(--muted-2)'};"
							>
								{p.commentCount > 0 ? p.commentCount : '—'}
							</td>
							<td style="padding-right:18px;text-align:right;">{@render rowMenu(p)}</td>
						</tr>
					{:else}
						<tr>
							<td colspan="9" class="empty">No posts match these filters.</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>

<!-- Footer: count + pagination -->
<div
	class="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center"
	class:pager-attached={view === 'list'}
	style="padding:14px 18px;font-size:12px;color:var(--muted);"
>
	<span>
		{#if filtered.length === 0}
			Showing 0 of {data.counts.all} stories
		{:else}
			Showing {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, filtered.length)} of
			{filtered.length}
			{filtered.length === 1 ? 'story' : 'stories'}
		{/if}
	</span>
	<nav class="flex flex-wrap" style="gap:4px;" aria-label="Pagination">
		<button
			type="button"
			class="pg"
			disabled={current === 1}
			aria-label="Previous page"
			onclick={() => (pageNo = current - 1)}>←</button
		>
		{#each pageButtons as b, i (i)}
			{#if b === '…'}
				<span class="pg" style="border-color:transparent;">…</span>
			{:else}
				<button
					type="button"
					class="pg"
					class:on={b === current}
					aria-current={b === current ? 'page' : undefined}
					onclick={() => (pageNo = b)}>{b}</button
				>
			{/if}
		{/each}
		<button
			type="button"
			class="pg"
			disabled={current === pageCount}
			aria-label="Next page"
			onclick={() => (pageNo = current + 1)}>→</button
		>
	</nav>
</div>

{#if isEditor && selection.length > 0}
	<div
		class="fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center overflow-x-auto md:left-[calc(50%+120px)]"
		style="background:var(--ink);color:#fff;padding:10px 16px;border-radius:10px;gap:14px;font-size:13px;box-shadow:0 6px 20px rgba(0,0,0,0.18);"
		role="toolbar"
		aria-label="Bulk actions"
	>
		<span
			class="shrink-0"
			style="font-family:var(--f-mono);font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:rgba(255,255,255,0.5);"
		>
			{selection.length} selected
		</span>
		<span class="shrink-0" style="width:1px;height:18px;background:rgba(255,255,255,0.15);"></span>
		<button type="button" class="bulk-btn" onclick={() => openBulk('move')}>Move to desk</button>
		<button type="button" class="bulk-btn" onclick={() => openBulk('reassign')}>
			Reassign author
		</button>
		<button type="button" class="bulk-btn" onclick={() => openBulk('tag')}>Add tag</button>
		<button type="button" class="bulk-btn" onclick={() => openBulk('archive')}>Archive</button>
		<button
			type="button"
			class="bulk-btn"
			style="color:var(--orange);"
			onclick={() => openBulk('publish')}
		>
			Publish all
		</button>
		<button
			type="button"
			class="bulk-btn"
			style="color:rgba(255,255,255,0.6);"
			aria-label="Clear selection"
			onclick={() => (selected = [])}
		>
			<X size={16} />
		</button>
	</div>
{/if}

<dialog
	bind:this={bulkDialog}
	class="bulk-dialog"
	aria-labelledby="bulk-dialog-title"
	onclose={() => (bulkMode = null)}
>
	{#if bulkMode}
		{@const copy = bulkCopy[bulkMode]}
		<form
			method="post"
			action={copy.action}
			use:enhance={() => {
				bulkBusy = true;
				return async ({ result, update }) => {
					await update();
					bulkBusy = false;
					if (result.type === 'success') selected = [];
					closeBulk();
				};
			}}
		>
			<h2
				id="bulk-dialog-title"
				style="font-family:var(--f-display);font-weight:600;font-size:18px;letter-spacing:-0.01em;"
			>
				{copy.title}
			</h2>

			{#each bulkIds as id (id)}
				<input type="hidden" name="ids" value={id} />
			{/each}

			{#if bulkMode === 'move'}
				<label class="mt-4 block text-[13px]" for="bulk-category">
					Move {plural(bulkIds.length)} to
				</label>
				<select
					id="bulk-category"
					name="categoryId"
					bind:value={moveCategoryId}
					required
					class="bulk-input mt-1.5"
				>
					<option value="" disabled>Choose a desk…</option>
					{#each data.categories as c (c.id)}
						<option value={String(c.id)}>{c.name}</option>
					{/each}
				</select>
			{:else if bulkMode === 'reassign'}
				<label class="mt-4 block text-[13px]" for="bulk-author">
					New author for {plural(bulkIds.length)}
				</label>
				<select
					id="bulk-author"
					name="authorId"
					bind:value={reassignAuthorId}
					required
					class="bulk-input mt-1.5"
				>
					<option value="" disabled>Choose a board member…</option>
					{#each data.members as m (m.userId)}
						<option value={m.userId}>
							{m.name} · {m.role === 'editor' ? 'Editor' : 'Writer'}
						</option>
					{/each}
				</select>
			{:else if bulkMode === 'tag'}
				<label class="mt-4 block text-[13px]" for="bulk-tag">
					Tag to add to {plural(bulkIds.length)}
				</label>
				<input
					id="bulk-tag"
					name="tag"
					type="text"
					bind:value={bulkTagName}
					required
					maxlength="100"
					autocomplete="off"
					list="bulk-tag-options"
					placeholder="e.g. Budget"
					class="bulk-input mt-1.5"
				/>
				<datalist id="bulk-tag-options">
					{#each data.tagOptions as t (t.slug)}
						<option value={t.name}></option>
					{/each}
				</datalist>
				<p class="mt-2 text-[12px]" style="color:var(--muted);">
					Existing tags on these posts are kept.
				</p>
			{:else if bulkMode === 'archive'}
				<p class="mt-3 text-[13px]" style="color:var(--ink-2);">
					Archive {plural(bulkIds.length)}? Archived posts are removed from the public site.
				</p>
			{:else}
				<p class="mt-3 text-[13px]" style="color:var(--ink-2);">
					Publish {plural(bulkIds.length)}? Posts without a publish date go live now; scheduled
					dates are kept.
				</p>
			{/if}

			<div class="mt-5 flex justify-end gap-2">
				<button type="button" class="abtn ghost" onclick={closeBulk} disabled={bulkBusy}>
					Cancel
				</button>
				<button type="submit" class="abtn primary" disabled={bulkBusy}>
					{bulkBusy ? 'Working…' : copy.submit}
				</button>
			</div>
		</form>
	{/if}
</dialog>

<style>
	/* The table panel is desktop-only; small screens use cards. */
	.panel.md-table,
	.panel.list-hidden {
		display: none;
	}
	@media (min-width: 768px) {
		.panel.md-table {
			display: block;
			border-bottom-left-radius: 0;
			border-bottom-right-radius: 0;
		}
		.pager-attached {
			background: #fff;
			border: 1px solid var(--line-2);
			border-top: 1px solid var(--line-2);
			margin-top: -1px;
			border-radius: 0 0 12px 12px;
		}
	}

	.chip {
		position: relative;
		max-width: 100%;
	}
	.chip > span {
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 220px;
	}
	.chip select {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		cursor: pointer;
		font-size: 16px;
	}
	.chip:focus-within {
		outline: 2px solid var(--orange);
		outline-offset: 1px;
	}

	.pg {
		min-width: 28px;
		height: 28px;
		padding: 0 6px;
		border-radius: 5px;
		border: 1px solid var(--line);
		background: #fff;
		color: var(--ink-2);
		font-size: 12px;
		display: inline-grid;
		place-items: center;
	}
	.pg.on {
		background: var(--ink);
		border-color: var(--ink);
		color: #fff;
	}
	.pg:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}
	@media (max-width: 767px) {
		.pg {
			min-width: 40px;
			height: 40px;
		}
	}

	.bulk-btn {
		flex-shrink: 0;
		color: #fff;
		font-size: 13px;
		min-height: 32px;
	}
	.bulk-btn:hover {
		text-decoration: underline;
	}

	.bulk-dialog {
		width: min(420px, calc(100vw - 2rem));
		margin: auto;
		padding: 20px;
		border: 1px solid var(--line);
		border-radius: 10px;
		background: #fff;
		color: var(--ink);
	}
	.bulk-dialog::backdrop {
		background: rgba(20, 20, 20, 0.4);
	}
	.bulk-input {
		width: 100%;
		padding: 8px 10px;
		font-family: inherit;
		font-size: 13px;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: #fcfaf5;
		color: var(--ink);
	}
	.bulk-input:focus {
		outline: 2px solid var(--orange);
		outline-offset: -1px;
	}
</style>
