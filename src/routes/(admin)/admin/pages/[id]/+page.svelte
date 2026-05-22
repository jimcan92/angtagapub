<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { ArrowLeft, ExternalLink, ChevronRight } from '@lucide/svelte';
	import RichEditor from '$lib/components/RichEditor.svelte';
	import { formatDate } from '$lib/utils';
	import { slugify } from '$lib/slug';

	let { data, form } = $props();
	const p = $derived(data.page);
	const initial = untrack(() => data.page);

	let title = $state(initial.title);
	let slug = $state(initial.slug);
	let body = $state(initial.body ?? '');
	let slugLocked = $state(true);
	let busy = $state(false);
	let activeAction = $state<string | null>(null);

	const isEditor = $derived(data.role === 'editor');

	function rebuildSlug() {
		slugLocked = false;
		slug = slugify(title);
	}

	function track(action: string) {
		return () => {
			busy = true;
			activeAction = action;
			return async ({ update }: { update: () => Promise<void> }) => {
				await update();
				busy = false;
				activeAction = null;
			};
		};
	}
</script>

<div class="editor-shell">
	<header class="bar">
		<div class="bar-left">
			<a href="/admin/pages" class="bar-back" aria-label="All pages">
				<ArrowLeft class="h-5 w-5" />
			</a>
			<span class="status-pill status-{p.status}">{p.status}</span>
			<span class="saved-at">Last saved {formatDate(p.updatedAt)}{#if form?.saved}· just now{/if}</span>
		</div>
		<div class="bar-right">
			{#if p.status === 'published'}
				<a href="/p/{p.slug}" target="_blank" rel="noopener" class="abtn abtn-ghost">
					<ExternalLink class="h-4 w-4" />
					Preview
				</a>
			{/if}
			<button
				form="page-form"
				type="submit"
				formaction="?/save"
				class="abtn abtn-ghost"
				disabled={busy}
				onclick={track('save')}
			>
				{busy && activeAction === 'save' ? 'Saving…' : 'Save'}
			</button>
			{#if isEditor}
				{#if p.status === 'published'}
					<button
						form="page-form"
						type="submit"
						formaction="?/unpublish"
						class="abtn abtn-dark"
						disabled={busy}
						onclick={track('unpublish')}
					>
						Unpublish
					</button>
				{:else}
					<button
						form="page-form"
						type="submit"
						formaction="?/publish"
						class="abtn abtn-primary"
						disabled={busy}
						onclick={track('publish')}
					>
						Publish
					</button>
				{/if}
				<button
					form="page-form"
					type="submit"
					formaction="?/delete"
					class="abtn abtn-ghost danger"
					disabled={busy}
					onclick={(e) => {
						if (!confirm('Delete this page? This cannot be undone.')) e.preventDefault();
					}}
				>
					Delete
				</button>
			{/if}
		</div>
	</header>

	{#if form?.error}
		<div class="banner err">{form.error}</div>
	{/if}

	<form
		id="page-form"
		method="post"
		use:enhance={track('save')}
		class="grid"
	>
		<div class="canvas-col">
			<input
				type="text"
				name="title"
				bind:value={title}
				placeholder="Title"
				class="title-input"
				required
			/>
			<RichEditor bind:value={body} name="body" />
		</div>

		<aside class="side-col">
			<div class="meta">
				<div class="meta-title">Page settings</div>
				<details class="acc" open>
					<summary>
						<ChevronRight class="acc-chev h-4 w-4" />
						<span>Permalink</span>
						<span class="acc-val">/p/{slug || 'auto'}</span>
					</summary>
					<div class="acc-body">
						<div class="row">
							<input
								name="slug"
								type="text"
								bind:value={slug}
								oninput={() => (slugLocked = true)}
							/>
							<button type="button" class="abtn abtn-ghost" onclick={rebuildSlug}>Reset</button>
						</div>
						<p class="hint">Public URL: <code>/p/{slug || 'slug'}</code></p>
					</div>
				</details>
			</div>
		</aside>
	</form>
</div>

<style>
	.editor-shell {
		display: flex;
		flex-direction: column;
		gap: 16px;
		margin: -8px -8px 0;
	}
	.bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 10px 12px;
		background: #fff;
		border: 1px solid var(--color-line);
		border-radius: 10px;
		position: sticky;
		top: 8px;
		z-index: 20;
	}
	.bar-left,
	.bar-right {
		display: flex;
		align-items: center;
		gap: 10px;
		flex-wrap: wrap;
	}
	.bar-back {
		display: inline-grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 999px;
		color: var(--color-ink-2);
		transition: background 0.12s ease;
	}
	.bar-back:hover {
		background: var(--color-paper-2);
	}
	.status-pill {
		font-family: var(--font-mono);
		font-size: 10.5px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		padding: 4px 8px;
		border-radius: 999px;
		border: 1px solid var(--color-line);
		color: var(--color-ink-2);
	}
	.status-pill.status-published {
		background: var(--color-orange);
		color: #fff;
		border-color: var(--color-orange);
	}
	.saved-at {
		font-size: 12px;
		color: var(--color-muted);
	}
	.danger {
		color: #b3261e !important;
	}

	.banner.err {
		padding: 10px 14px;
		background: #fef1f0;
		border: 1px solid #f4c8c4;
		border-radius: 8px;
		color: #b3261e;
		font-size: 13px;
	}

	.grid {
		display: grid;
		grid-template-columns: 1fr;
		gap: 16px;
	}
	@media (min-width: 1024px) {
		.grid {
			grid-template-columns: minmax(0, 1fr) 320px;
		}
	}
	.canvas-col {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
	}
	.side-col {
		min-width: 0;
	}

	.meta {
		background: #fff;
		border: 1px solid var(--color-line);
		border-radius: 8px;
		overflow: hidden;
	}
	.meta-title {
		padding: 14px 16px;
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 15px;
		color: var(--color-ink);
		border-bottom: 1px solid var(--color-line);
		background: #fcfaf5;
	}
	.acc > summary {
		list-style: none;
		display: grid;
		grid-template-columns: 16px 1fr auto;
		align-items: center;
		gap: 10px;
		padding: 12px 16px;
		font-size: 13px;
		color: var(--color-ink);
		cursor: pointer;
		user-select: none;
	}
	.acc > summary::-webkit-details-marker {
		display: none;
	}
	.acc > summary :global(.acc-chev) {
		color: var(--color-muted);
		transition: transform 0.15s ease;
	}
	.acc[open] > summary :global(.acc-chev) {
		transform: rotate(90deg);
	}
	.acc-val {
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--color-muted);
	}
	.acc-body {
		padding: 0 16px 14px 42px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.acc-body input[type='text'] {
		font-family: inherit;
		font-size: 13px;
		padding: 8px 10px;
		border: 1px solid var(--color-line);
		border-radius: 6px;
		background: #fcfaf5;
		color: var(--color-ink);
		width: 100%;
	}
	.row {
		display: flex;
		gap: 8px;
		align-items: center;
	}
	.row > input {
		flex: 1;
	}
	.hint {
		font-size: 11.5px;
		color: var(--color-muted);
		margin: 0;
	}
	.hint code {
		font-family: var(--font-mono);
		background: var(--color-paper-2);
		padding: 0.12em 0.35em;
		border-radius: 3px;
	}
</style>
