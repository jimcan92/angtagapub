<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDate } from '$lib/utils';
	import { deskColor } from '$lib/desk';
	import { Search, Plus, MoreHorizontal, X } from '@lucide/svelte';

	let { data, form } = $props();

	const isEditor = $derived(data.role === 'editor');

	// Bulk selection (editor-only). Only rows visible under the current filter count as selected.
	let selected = $state<number[]>([]);
	type BulkMode = 'move' | 'reassign' | 'archive' | 'publish';
	let bulkMode = $state<BulkMode | null>(null);
	let bulkBusy = $state(false);
	let bulkDialog = $state<HTMLDialogElement | null>(null);
	let moveCategoryId = $state('');
	let reassignAuthorId = $state('');

	let activeTab = $state<'all' | 'published' | 'pending' | 'scheduled' | 'draft' | 'archived'>(
		'all'
	);
	let q = $state('');

	const filtered = $derived(
		data.posts.filter((p) => {
			if (activeTab !== 'all') {
				if (activeTab === 'scheduled') return false;
				if (activeTab === 'pending' && p.status !== 'pending') return false;
				if (activeTab === 'published' && p.status !== 'published') return false;
				if (activeTab === 'draft' && p.status !== 'draft') return false;
				if (activeTab === 'archived' && p.status !== 'archived') return false;
			}
			if (q.trim()) {
				const needle = q.toLowerCase();
				return (
					p.title.toLowerCase().includes(needle) ||
					p.authorName.toLowerCase().includes(needle) ||
					p.categoryName.toLowerCase().includes(needle)
				);
			}
			return true;
		})
	);

	const tabs = $derived([
		{ k: 'all' as const, l: 'All', n: data.counts.all },
		{ k: 'published' as const, l: 'Published', n: data.counts.published },
		{ k: 'pending' as const, l: 'In review', n: data.counts.pending },
		{ k: 'scheduled' as const, l: 'Scheduled', n: 0 },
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
		publish: { title: 'Publish all', action: '?/bulkPublish', submit: 'Publish all' }
	};

	function openBulk(mode: BulkMode) {
		bulkMode = mode;
		moveCategoryId = '';
		reassignAuthorId = '';
		bulkDialog?.showModal();
	}

	function closeBulk() {
		bulkDialog?.close();
	}

	function plural(n: number) {
		return `${n} ${n === 1 ? 'post' : 'posts'}`;
	}

	function statusLabel(s: string) {
		if (s === 'pending') return 'Review';
		return s.charAt(0).toUpperCase() + s.slice(1);
	}
</script>

<div class="mx-auto w-full max-w-[1200px]">
	<!-- Header -->
	<header class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
		<div>
			<div class="kicker">Library · {data.counts.all} stories</div>
			<h1
				class="mt-1.5 text-2xl sm:text-3xl"
				style="font-family:var(--font-display);font-weight:600;letter-spacing:-0.02em;"
			>
				Posts
			</h1>
			<p class="mt-1 text-[13px]" style="color:var(--color-muted);">
				All stories across desks · This academic year
			</p>
		</div>
		<div class="flex flex-wrap gap-2">
			<button type="button" class="abtn abtn-ghost hidden sm:inline-flex">Export CSV</button>
			<button type="button" class="abtn abtn-ghost hidden sm:inline-flex">Import</button>
			<a href="/admin/posts/new" class="abtn abtn-primary">
				<Plus class="h-3.5 w-3.5" />
				New post
			</a>
		</div>
	</header>

	{#if form?.bulk}
		<div
			class="mb-3.5 rounded-lg border px-3.5 py-2.5 text-[13px]"
			style="background:#eef6ee;border-color:#cfe3cf;color:var(--color-leaf);"
			role="status"
		>
			{form.bulk}
		</div>
	{:else if form?.error}
		<div
			class="mb-3.5 rounded-lg border px-3.5 py-2.5 text-[13px]"
			style="background:#fef1f0;border-color:#f4c8c4;color:#b3261e;"
			role="alert"
		>
			{form.error}
		</div>
	{/if}

	<!-- Status tabs — horizontal scroll on mobile -->
	<div class="-mx-4 mb-3.5 overflow-x-auto sm:mx-0">
		<div class="flex min-w-max gap-0 border-b px-4 sm:px-0" style="border-color:var(--color-line);">
			{#each tabs as t}
				{@const active = activeTab === t.k}
				<button
					type="button"
					onclick={() => (activeTab = t.k)}
					class="flex shrink-0 items-center gap-2 px-4 py-2.5 text-[13px] font-medium"
					style:color={active ? 'var(--color-ink)' : 'var(--color-muted)'}
					style:border-bottom={active ? '2px solid var(--color-orange)' : '2px solid transparent'}
					style:margin-bottom="-1px"
				>
					{t.l}
					<span
						class="rounded px-1.5 text-[10.5px]"
						style:background={active ? 'var(--color-orange-soft)' : 'var(--color-paper-2)'}
						style:color={active ? 'var(--color-orange-deep)' : 'var(--color-muted)'}
						style="font-family:var(--font-mono);"
					>
						{t.n}
					</span>
				</button>
			{/each}
		</div>
	</div>

	<!-- Filters -->
	<div class="mb-3.5 flex flex-wrap items-center gap-2">
		<div
			class="flex w-full min-w-0 items-center gap-2 rounded-md border bg-white px-3 py-2 text-[13px] sm:w-auto sm:max-w-[320px] sm:flex-1"
			style="border-color:var(--color-line);color:var(--color-muted);"
		>
			<Search class="h-3.5 w-3.5 shrink-0" />
			<input
				type="text"
				bind:value={q}
				placeholder="Search title, byline, body…"
				class="min-w-0 flex-1 border-0 bg-transparent text-[13px] outline-none"
				style="font-family:inherit;color:var(--color-ink);"
			/>
		</div>
		<button type="button" class="abtn abtn-ghost hidden md:inline-flex">⌄ Desk: All</button>
		<button type="button" class="abtn abtn-ghost hidden lg:inline-flex">⌄ Author: All</button>
		<button type="button" class="abtn abtn-ghost hidden lg:inline-flex">⌄ Date</button>
		<div
			class="ml-auto hidden gap-1 rounded-md p-[3px] sm:flex"
			style="background:var(--color-paper-2);"
		>
			<button
				type="button"
				class="rounded px-2.5 py-1 text-[11px]"
				style="background:#fff;font-family:var(--font-mono);letter-spacing:0.1em;"
			>
				LIST
			</button>
			<button
				type="button"
				class="rounded px-2.5 py-1 text-[11px]"
				style="color:var(--color-muted);font-family:var(--font-mono);letter-spacing:0.1em;"
			>
				GRID
			</button>
		</div>
	</div>

	<!-- Card list on small screens -->
	<div class="flex flex-col gap-2 md:hidden">
		{#each filtered as p (p.id)}
			<a
				href="/admin/posts/{p.id}"
				class="block rounded-lg border bg-white p-4"
				style="border-color:var(--color-line-2);"
			>
				<div class="flex items-start gap-3">
					<div
						class="shrink-0 rounded"
						style="width:46px;height:46px;background:linear-gradient(135deg, {deskColor(
							p.categorySlug
						)}33, {deskColor(p.categorySlug)}66);"
					></div>
					<div class="min-w-0 flex-1">
						<div class="font-medium" style="color:var(--color-ink);">{p.title}</div>
						<div
							class="mt-0.5 truncate text-[11px]"
							style="color:var(--color-muted);font-family:var(--font-mono);letter-spacing:0.05em;"
						>
							/{p.slug}
						</div>
						<div class="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
							<span class="inline-flex items-center gap-1.5">
								<span
									class="h-1.5 w-1.5 rounded-full"
									style="background:{deskColor(p.categorySlug)};"
								></span>
								{p.categoryName}
							</span>
							<span class="status status-{p.status}">{statusLabel(p.status)}</span>
							<span style="color:var(--color-muted);">{p.authorName}</span>
						</div>
						<div class="mt-1.5 flex justify-between text-[11px]" style="color:var(--color-muted);">
							<span style="font-family:var(--font-mono);">{formatDate(p.updatedAt)}</span>
							<span style="font-family:var(--font-mono);color:var(--color-ink);">
								{p.viewCount > 0 ? p.viewCount.toLocaleString() : '—'} reads
							</span>
						</div>
					</div>
				</div>
			</a>
		{:else}
			<p class="byline py-10 text-center">No items match this filter.</p>
		{/each}
	</div>

	<!-- Table on md+ -->
	<div class="panel hidden md:block" style="padding:0;">
		<div class="overflow-x-auto">
			<table class="w-full border-collapse text-[13px]" style="min-width:760px;">
				<thead>
					<tr>
						<th
							class="pl-5 text-left"
							style="width:32px;padding:10px 12px;border-bottom:1px solid var(--color-line);"
						>
							{#if isEditor}
								<input
									type="checkbox"
									aria-label="Select all visible posts"
									checked={allSelected}
									indeterminate={someSelected}
									disabled={filtered.length === 0}
									onchange={(e) => toggleAll(e.currentTarget.checked)}
								/>
							{/if}
						</th>
						{#each ['Title', 'Desk', 'Author', 'Status', 'Updated', 'Reads', ''] as h}
							<th
								class="text-left uppercase"
								style="padding:10px 12px;border-bottom:1px solid var(--color-line);font-family:var(--font-mono);font-size:10px;letter-spacing:0.14em;color:var(--color-muted);"
							>
								{h}
							</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each filtered as p (p.id)}
						<tr style="border-bottom:1px solid var(--color-line-2);" class="hover:bg-[#FBF7EE]">
							<td class="pl-5" style="padding:14px 12px;">
								{#if isEditor}
									<input
										type="checkbox"
										aria-label="Select “{p.title}”"
										checked={selection.includes(p.id)}
										onchange={(e) => toggleOne(p.id, e.currentTarget.checked)}
									/>
								{/if}
							</td>
							<td style="padding:14px 12px;">
								<div class="flex items-center gap-3">
									<div
										class="shrink-0 rounded"
										style="width:46px;height:34px;background:linear-gradient(135deg, {deskColor(
											p.categorySlug
										)}33, {deskColor(p.categorySlug)}66);"
									></div>
									<div class="flex min-w-0 flex-col gap-0.5">
										<a
											href="/admin/posts/{p.id}"
											class="truncate font-medium hover:underline"
											style="color:var(--color-ink);max-width:380px;"
										>
											{p.title}
										</a>
										<span
											class="truncate text-[11px]"
											style="color:var(--color-muted);font-family:var(--font-mono);letter-spacing:0.05em;"
										>
											/{p.slug}
										</span>
									</div>
								</div>
							</td>
							<td style="padding:14px 12px;">
								<span class="inline-flex items-center gap-1.5 text-[12px]">
									<span
										class="h-1.5 w-1.5 rounded-full"
										style="background:{deskColor(p.categorySlug)};"
									></span>
									{p.categoryName}
								</span>
							</td>
							<td style="padding:14px 12px;color:var(--color-ink-2);">{p.authorName}</td>
							<td style="padding:14px 12px;">
								<span class="status status-{p.status}">{statusLabel(p.status)}</span>
							</td>
							<td
								style="padding:14px 12px;color:var(--color-muted);font-family:var(--font-mono);font-size:11.5px;letter-spacing:0.05em;white-space:nowrap;"
							>
								{formatDate(p.updatedAt)}
							</td>
							<td
								style="padding:14px 12px;text-align:right;font-family:var(--font-mono);font-size:12px;color:var(--color-ink);"
							>
								{p.viewCount > 0 ? p.viewCount.toLocaleString() : '—'}
							</td>
							<td class="pr-5" style="padding:14px 12px;color:var(--color-muted);">
								<MoreHorizontal class="h-4 w-4" />
							</td>
						</tr>
					{:else}
						<tr>
							<td colspan="8" class="byline py-10 text-center">No items match this filter.</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<div
			class="flex flex-col items-start justify-between gap-2 border-t px-5 py-3.5 text-[12px] sm:flex-row sm:items-center"
			style="border-color:var(--color-line-2);color:var(--color-muted);"
		>
			<span>Showing {filtered.length} of {data.counts.all} stories</span>
			<div class="flex gap-1">
				{#each ['←', '1', '→'] as p}
					<button
						type="button"
						class="h-7 w-7 rounded border text-[12px]"
						style:border-color="var(--color-line)"
						style:background={p === '1' ? 'var(--color-ink)' : '#fff'}
						style:color={p === '1' ? '#fff' : 'var(--color-ink-2)'}
					>
						{p}
					</button>
				{/each}
			</div>
		</div>
	</div>
	{#if isEditor && selection.length > 0}
		<div
			class="fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3.5 overflow-x-auto rounded-[10px] px-4 py-2.5 text-[13px] text-white"
			style="background:var(--color-ink);box-shadow:0 6px 20px rgba(0,0,0,0.18);"
			role="toolbar"
			aria-label="Bulk actions"
		>
			<span
				class="shrink-0 uppercase"
				style="font-family:var(--font-mono);font-size:11px;letter-spacing:0.1em;color:rgba(255,255,255,0.5);"
			>
				{selection.length} selected
			</span>
			<span class="h-[18px] w-px shrink-0" style="background:rgba(255,255,255,0.15);"></span>
			<button type="button" class="shrink-0 hover:underline" onclick={() => openBulk('move')}>
				Move to desk
			</button>
			<button type="button" class="shrink-0 hover:underline" onclick={() => openBulk('reassign')}>
				Reassign author
			</button>
			<button type="button" class="shrink-0 hover:underline" onclick={() => openBulk('archive')}>
				Archive
			</button>
			<button
				type="button"
				class="shrink-0 hover:underline"
				style="color:var(--color-orange);"
				onclick={() => openBulk('publish')}
			>
				Publish all
			</button>
			<button
				type="button"
				class="shrink-0 rounded p-0.5"
				style="color:rgba(255,255,255,0.6);"
				aria-label="Clear selection"
				onclick={() => (selected = [])}
			>
				<X class="h-4 w-4" />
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
					class="text-lg"
					style="font-family:var(--font-display);font-weight:600;letter-spacing:-0.01em;"
				>
					{copy.title}
				</h2>

				{#each selection as id (id)}
					<input type="hidden" name="ids" value={id} />
				{/each}

				{#if bulkMode === 'move'}
					<label class="mt-4 block text-[13px]" for="bulk-category">
						Move {plural(selection.length)} to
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
						New author for {plural(selection.length)}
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
				{:else if bulkMode === 'archive'}
					<p class="mt-3 text-[13px]" style="color:var(--color-ink-2);">
						Archive {plural(selection.length)}? Archived posts are removed from the public site.
					</p>
				{:else}
					<p class="mt-3 text-[13px]" style="color:var(--color-ink-2);">
						Publish {plural(selection.length)}? Posts without a publish date go live now; scheduled
						dates are kept.
					</p>
				{/if}

				<div class="mt-5 flex justify-end gap-2">
					<button type="button" class="abtn abtn-ghost" onclick={closeBulk} disabled={bulkBusy}>
						Cancel
					</button>
					<button type="submit" class="abtn abtn-primary" disabled={bulkBusy}>
						{bulkBusy ? 'Working…' : copy.submit}
					</button>
				</div>
			</form>
		{/if}
	</dialog>
</div>

<style>
	.bulk-dialog {
		width: min(420px, calc(100vw - 2rem));
		margin: auto;
		padding: 20px;
		border: 1px solid var(--color-line);
		border-radius: 10px;
		background: #fff;
		color: var(--color-ink);
	}
	.bulk-dialog::backdrop {
		background: rgba(20, 20, 20, 0.4);
	}
	.bulk-input {
		width: 100%;
		padding: 8px 10px;
		font-family: inherit;
		font-size: 13px;
		border: 1px solid var(--color-line);
		border-radius: 6px;
		background: #fcfaf5;
		color: var(--color-ink);
	}
	.bulk-input:focus {
		outline: 2px solid var(--color-orange);
		outline-offset: -1px;
	}
</style>
